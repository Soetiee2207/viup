// Biến manifest (VideoSpec v2/v3 + word timings) thành timeline hoạt cảnh kể chuyện 2D/2.5D và sự kiện SFX.
import {getRecipe} from './recipes/index.ts';
import type {
	Beat,
	BeatGrid,
	BeatLighting,
	Bg,
	Camera,
	Emotion,
	Guest,
	Line,
	Manifest,
	Mood,
	Pose,
	Prop,
	SceneArchetype,
	Sfx,
	Transition,
	VisualData,
	Word,
} from './types.ts';

export type ScenePropItem = Required<Prop>;

export type Scene = {
	index: number;
	from: number;
	to: number;
	line: number;
	firstInLine: boolean;
	recipe?: string;
	mood: Mood;
	emotion: Emotion;
	pose: Pose;
	camera: Camera;
	scene: SceneArchetype;
	props: ScenePropItem[];
	visualData?: VisualData;
	cueFrames?: number[];
	lighting?: BeatLighting;
	label: string | null;
	labelAt: number;
	bg: Bg;
	transition: Transition;
	who: 'host' | 'guest';
	guest?: Guest | null;
	words: Word[];
};

export type SfxEvent = {frame: number; sound: Sfx; volume: number};

export type Timeline = {
	scenes: Scene[];
	sfx: SfxEvent[];
	hookEnd: number;
};

const BEAT_SECONDS = 1.7;
const MAX_BEATS = 3;
const LEAD_SECONDS = 0.1;
const HOOK_SECONDS = 2.1;
export const LABEL_DELAY = 7;

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

const findPhrase = (words: Word[], phrase: string, min: number): number | null => {
	const want = phrase.split(/\s+/).map(norm).filter(Boolean);
	for (let i = min; i + want.length <= words.length; i++) {
		if (want.length && want.every((w, k) => norm(words[i + k].text) === w)) return i;
	}
	return null;
};

export const splitWords = (words: Word[], n: number, start: number, end: number, froms: (string | undefined)[] = []): Word[][] => {
	n = Math.max(1, Math.min(n, words.length));
	if (n === 1) return [words];
	const cuts: number[] = [];
	for (let j = 1; j < n; j++) {
		const target = start + ((end - start) * j) / n;
		const min = (cuts.at(-1) ?? 0) + 1;
		const max = words.length - (n - j);
		const fixed = froms[j] ? findPhrase(words, froms[j]!, min) : null;
		if (fixed !== null && fixed <= max) {
			cuts.push(fixed);
			continue;
		}
		let best = min;
		let bestCost = Infinity;
		for (let i = min; i <= max; i++) {
			const punct = /[,.!?:;…]$/.test(words[i - 1].text);
			const pause = Math.min(0.3, words[i].start - words[i - 1].end);
			const cost = Math.abs(words[i].start - target) + (punct ? 0 : 0.45) - pause * 2;
			if (cost < bestCost) {
				bestCost = cost;
				best = i;
			}
		}
		cuts.push(best);
	}
	return [0, ...cuts].map((c, j) => words.slice(c, cuts[j] ?? words.length));
};

const autoBeats = (line: Line, isFirst: boolean, isLast: boolean): Beat[] => {
	const dur = line.end - line.start;
	const k = Math.max(1, Math.min(MAX_BEATS, Math.round(dur / BEAT_SECONDS), line.words.length));
	const baseScene: SceneArchetype = isFirst ? 'hook-slam' : isLast ? 'debate-cta' : 'narrator-stage';
	return Array.from({length: k}, (_, i) => ({
		scene: i === 0 ? baseScene : 'narrator-stage',
	}));
};

const inferScene = (beat: Beat, lineIndex: number, beatIndex: number, totalLines: number, hasGuest: boolean, who: 'host' | 'guest'): SceneArchetype => {
	const recipe = getRecipe(beat.recipe);
	const raw = beat.scene ?? recipe?.scene;
	if (raw) return raw === 'dialogue-stage' && !hasGuest ? 'narrator-stage' : raw;
	if (lineIndex === 0 && beatIndex === 0) return 'hook-slam';
	if (lineIndex === totalLines - 1 && beatIndex === 0) return 'debate-cta';
	if (beat.visualData?.flowSteps?.length) return 'flow-diagram';
	if (beat.visualData?.meter) return 'meter-gauge';
	if (beat.visualData?.dossier?.lines?.length) return 'spotlight-redact';
	if (beat.visualData?.cards?.length) return 'evidence-board';
	if (beat.visualData?.location || beat.visualData?.coords) return 'map-pin';
	if (beat.visualData?.stat) return 'stat-reveal';
	if (beat.visualData?.compare) return 'split-compare';
	if (beat.visualData?.messages?.length) return 'chat-bubble';
	if (beat.visualData?.ctaQuestion) return 'debate-cta';
	if (who === 'guest' && hasGuest) return 'dialogue-stage';
	if (beat.props?.length) return 'object-spotlight';
	return 'narrator-stage';
};

const bgFor = (mood: Mood, scene: SceneArchetype, emotion: Emotion): Bg => {
	if (scene === 'mind-blown' || emotion === 'hoanghot') return 'speedlines';
	if (
		scene === 'evidence-board' ||
		scene === 'map-pin' ||
		scene === 'timeline' ||
		scene === 'stat-reveal' ||
		scene === 'flow-diagram' ||
		scene === 'meter-gauge' ||
		scene === 'spotlight-redact'
	)
		return 'grid';
	if (scene === 'hook-slam' || scene === 'object-spotlight') return 'spotlight';
	if (emotion === 'buon' || mood === 'eerie') return 'gloom';
	if (mood === 'funny') return 'burst';
	return 'bokeh';
};

const autoSfxFor = (scene: SceneArchetype, transition: Transition): Sfx | null => {
	if (scene === 'mind-blown') return 'vine-boom';
	if (scene === 'hook-slam') return 'glitch';
	if (scene === 'chat-bubble') return 'typing';
	if (scene === 'map-pin') return 'radar-ping';
	if (scene === 'spotlight-redact') return 'paper-slide';
	if (scene === 'meter-gauge' || scene === 'stat-reveal') return 'tick';
	if (scene === 'evidence-board' || scene === 'timeline' || scene === 'flow-diagram') return 'pop';
	if (transition === 'flash' || transition === 'slide' || transition === 'spin' || transition === 'whip-left' || transition === 'whip-right')
		return 'whoosh';
	return null;
};

const snapToBeatSec = (sec: number, grid: BeatGrid | null | undefined, minSec: number, maxSec: number): number => {
	if (!grid || !grid.beats.length || grid.loopDurationSec <= 0) return sec;
	const cycle = Math.floor(sec / grid.loopDurationSec);
	const candidates: number[] = [];
	for (let c = Math.max(0, cycle - 1); c <= cycle + 1; c++) {
		const offset = c * grid.loopDurationSec;
		for (const b of grid.beats) candidates.push(offset + b);
	}
	let best = sec;
	let bestDist = 0.12; // cửa sổ snap ±120ms
	for (const cand of candidates) {
		if (cand < minSec || cand > maxSec) continue;
		const dist = Math.abs(cand - sec);
		if (dist < bestDist) {
			bestDist = dist;
			best = cand;
		}
	}
	return best;
};

const extractCueWords = (vd?: VisualData): (string | undefined)[] => {
	if (!vd) return [];
	if (vd.flowSteps?.length) return vd.flowSteps.map((s) => s.cueWord);
	if (vd.dossier?.lines?.length) return vd.dossier.lines.map((l) => l.cueWord);
	if (vd.cards?.length) return vd.cards.map((c) => c.cueWord);
	if (vd.stat?.bars?.length) return vd.stat.bars.map((b) => b.cueWord);
	if (vd.messages?.length) return vd.messages.map((m) => m.cueWord);
	return [];
};

export const resolveCueFrames = (words: Word[], cueWords: (string | undefined)[], sceneFromFrame: number, fps: number): number[] | undefined => {
	if (!cueWords.some(Boolean) || !words.length) return undefined;
	let cursor = 0;
	return cueWords.map((cw, idx) => {
		if (cw) {
			const pos = findPhrase(words, cw, cursor);
			if (pos !== null) {
				cursor = pos + 1;
				return Math.max(0, Math.round(words[pos].start * fps) - sceneFromFrame);
			}
		}
		return idx * 6;
	});
};

export const buildTimeline = (manifest: Manifest, durationInFrames: number): Timeline => {
	const {fps} = manifest;
	const f = (s: number) => Math.round(s * fps);
	const mood: Mood = manifest.mood ?? 'mystery';
	const scenes: Scene[] = [];
	const sfx: SfxEvent[] = [];
	const hookEnd = manifest.hook ? f(HOOK_SECONDS) : 0;
	const totalLines = manifest.lines.length;
	const hasGuest = Boolean(manifest.guest);
	const allowBeatSync = manifest.beatSync !== false && Boolean(manifest.beatGrid);
	const grid = allowBeatSync ? manifest.beatGrid : null;

	manifest.lines.forEach((line, li) => {
		const specBeats = line.beats?.length ? line.beats : autoBeats(line, li === 0, li === totalLines - 1);
		const groups = splitWords(
			line.words,
			specBeats.length,
			line.words[0]?.start ?? line.start,
			line.words.at(-1)?.end ?? line.end,
			specBeats.map((b) => b.from),
		);
		const who = line.speaker === 'guest' && hasGuest ? 'guest' : 'host';

		groups.forEach((words, bi) => {
			const beat = specBeats[bi] ?? {};
			const recipe = getRecipe(beat.recipe);
			const scene = inferScene(beat, li, bi, totalLines, hasGuest, who);
			const props: ScenePropItem[] = (beat.props ?? []).map((p) => ({icon: p.icon, count: Math.max(1, p.count ?? 1)}));
			const label = beat.label ?? null;

			const rawStartSec =
				bi === 0
					? li === 0
						? 0
						: Math.max(line.start - LEAD_SECONDS, manifest.lines[li - 1].end)
					: words[0].start;
			const minBound = scenes.length > 0 ? scenes.at(-1)!.from / fps + 0.35 : 0;
			const maxBound = Math.max(minBound, (words[0]?.end ?? rawStartSec + 0.2) - 0.04);
			const startSec = scenes.length === 0 ? 0 : snapToBeatSec(rawStartSec, grid, minBound, maxBound);

			const from = f(startSec);
			const labelAt = Math.max(LABEL_DELAY, hookEnd - from + 4);

			const transition: Transition =
				beat.transition ??
				recipe?.defaultTransition ??
				(scenes.length === 0
					? 'zoom'
					: scene === 'mind-blown'
						? 'flash'
						: bi > 0
							? 'cut'
							: li % 2 === 0
								? 'slide'
								: 'zoom');

			const pose: Pose =
				beat.pose ??
				line.pose ??
				(scene === 'hook-slam'
					? 'shock'
					: scene === 'mind-blown'
						? 'mindblown'
						: scene === 'evidence-board' || scene === 'map-pin' || scene === 'spotlight-redact'
							? 'hold-prop'
							: scene === 'debate-cta'
								? 'point'
								: 'idle');

			const camera: Camera =
				beat.camera ??
				recipe?.defaultCamera ??
				line.camera ??
				(scene === 'hook-slam'
					? 'zoom-punch'
					: scene === 'mind-blown'
						? 'shake'
						: bi % 2 === 0
							? 'wide'
							: 'pan-right');

			const cueWords = extractCueWords(beat.visualData);
			const cueFrames = resolveCueFrames(words, cueWords, from, fps);

			scenes.push({
				index: scenes.length,
				from,
				to: 0,
				line: li,
				firstInLine: bi === 0,
				recipe: beat.recipe,
				mood,
				emotion: line.emotion,
				pose,
				camera,
				scene,
				props,
				visualData: beat.visualData,
				cueFrames,
				lighting: beat.lighting,
				label,
				labelAt,
				bg: beat.bg ?? bgFor(mood, scene, line.emotion),
				transition,
				who,
				guest: manifest.guest,
				words,
			});

			// Lớp 1: Pre-cut cue (riser / whoosh-soft đặt sớm 8 frame trước khi cắt cảnh)
			const preCut = beat.preCutSfx ?? recipe?.preCutSfx;
			if (scenes.length > 1 && preCut && preCut !== 'none' && from >= 10) {
				sfx.push({frame: from - 8, sound: preCut, volume: preCut === 'riser' ? 0.32 : 0.24});
			}

			// Lớp 2: Impact cue tại điểm vào scene
			const chosenSfx = beat.sfx === 'none' ? null : (beat.sfx ?? recipe?.defaultSfx ?? autoSfxFor(scene, transition));
			if (chosenSfx && chosenSfx !== 'none') {
				sfx.push({frame: from, sound: chosenSfx, volume: chosenSfx === 'vine-boom' || chosenSfx === 'sub-drop' ? 0.65 : 0.42});
			}

			// Lớp 3: Micro-SFX theo cueFrames (tối đa 3 micro-SFX/scene) hoặc label ding
			if (cueFrames && cueFrames.length > 0) {
				const microSound: Sfx = scene === 'chat-bubble' ? 'typing' : scene === 'evidence-board' || scene === 'spotlight-redact' ? 'shutter' : 'tick';
				cueFrames.slice(0, 3).forEach((cf) => {
					if (cf > 2) sfx.push({frame: from + cf, sound: microSound, volume: 0.28});
				});
			} else if (label) {
				sfx.push({frame: from + labelAt, sound: 'ding', volume: 0.26});
			}
		});
	});

	scenes.forEach((s, i) => {
		s.to = scenes[i + 1]?.from ?? durationInFrames;
	});
	const kept = scenes.filter((s) => s.to > s.from);
	kept.forEach((s, i) => {
		s.index = i;
	});

	return {scenes: kept, sfx: sfx.filter((e) => e.frame >= 0 && e.frame < durationInFrames), hookEnd};
};
