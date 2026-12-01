// Kiểm tra VideoSpec v2 bằng code: độ dài, icon có thật, `from` khớp lời thoại, scene & visualData hợp lệ.
import {existsSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {findRepoRoot} from '@viup/core';
import type {Prop, SceneArchetype, VideoSpec} from '@viup/video/types';

type IconSetData = {icons: Record<string, unknown>; aliases?: Record<string, {parent: string}>};
let cachedData: {iconSet: IconSetData; icons: Set<string>} | null = null;

const getIconData = () => {
	if (cachedData) return cachedData;
	const fallbackPath = join(findRepoRoot(), 'node_modules', '@iconify-json', 'fluent-emoji-flat', 'icons.json');
	let jsonPath = fallbackPath;
	try {
		const req = createRequire(import.meta.url);
		const resolved = req.resolve('@iconify-json/fluent-emoji-flat/icons.json');
		if (existsSync(resolved)) jsonPath = resolved;
	} catch {}
	const iconSet = JSON.parse(readFileSync(/*turbopackIgnore: true*/ jsonPath, 'utf8')) as IconSetData;
	cachedData = {iconSet, icons: new Set(Object.keys(iconSet.icons))};
	return cachedData;
};

export const iconNames = () =>
	[...getIconData().icons].filter((n) => !/-(light|medium-light|medium|medium-dark|dark)$/.test(n) && !/skin-tone/.test(n));

const nearestIcon = (name: string): string | null => {
	const {iconSet, icons} = getIconData();
	const alias = iconSet.aliases?.[name]?.parent;
	if (alias && icons.has(alias)) return alias;
	const want = name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
	let best: string | null = null;
	let bestScore = 0;
	for (const icon of iconNames()) {
		const parts = icon.split('-');
		const hit = want.filter((w) => parts.includes(w)).length;
		const score = hit / Math.max(1, want.length) - (parts.length - hit) * 0.05;
		if (hit > 0 && score > bestScore) {
			bestScore = score;
			best = icon;
		}
	}
	return bestScore >= 0.5 ? best : null;
};

const fixIcon = (icon: string | undefined, context: string, warnings: string[]): string | undefined => {
	if (!icon) return undefined;
	if (getIconData().icons.has(icon)) return icon;
	const fixed = nearestIcon(icon);
	warnings.push(`${context}: icon "${icon}" không có${fixed ? `, thay bằng "${fixed}"` : ', bỏ đi'}`);
	return fixed ?? undefined;
};

export const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
export const words = (s: string) => s.split(/\s+/).filter((w) => norm(w));

const findPhrase = (text: string[], phrase: string, min: number) => {
	const want = words(phrase).map(norm);
	for (let i = min; i + want.length <= text.length; i++) {
		if (want.length && want.every((w, k) => norm(text[i + k]) === w)) return i;
	}
	return -1;
};

export const LIMITS = {minLines: 5, maxLines: 16, minWords: 80, maxWords: 195, maxLineWords: 30, maxHook: 36, maxLabel: 26};

const VALID_SCENES = new Set<SceneArchetype>([
	'hook-slam',
	'narrator-stage',
	'evidence-board',
	'map-pin',
	'timeline',
	'stat-reveal',
	'split-compare',
	'chat-bubble',
	'dialogue-stage',
	'object-spotlight',
	'mind-blown',
	'debate-cta',
	'flow-diagram',
	'meter-gauge',
	'spotlight-redact',
]);

export type Check = {errors: string[]; warnings: string[]; words: number};

export const validateSpec = (spec: VideoSpec): Check => {
	const errors: string[] = [];
	const warnings: string[] = [];
	const n = spec.lines.length;
	if (n < LIMITS.minLines || n > LIMITS.maxLines) errors.push(`Có ${n} câu, cần ${LIMITS.minLines}–${LIMITS.maxLines} câu`);
	const total = spec.lines.reduce((s, l) => s + words(l.text).length, 0);
	if (total < LIMITS.minWords || total > LIMITS.maxWords)
		errors.push(`Tổng ${total} chữ, cần ${LIMITS.minWords}–${LIMITS.maxWords} chữ (≈ 35–65 giây)`);

	if (spec.guest) {
		if (spec.guest.icon) spec.guest.icon = fixIcon(spec.guest.icon, 'Khách', warnings);
		spec.guest.name = spec.guest.name.trim().slice(0, 20);
		const guestLines = spec.lines.filter((l) => l.speaker === 'guest').length;
		if (guestLines < 1) {
			warnings.push('Có guest nhưng không có câu speaker="guest", bỏ guest');
			delete spec.guest;
		}
	} else {
		for (const l of spec.lines) if (l.speaker === 'guest') l.speaker = 'host';
	}

	if (spec.hook && spec.hook.length > LIMITS.maxHook) {
		spec.hook = spec.hook.slice(0, LIMITS.maxHook).trim();
		warnings.push(`Hook quá dài, tự cắt còn ${LIMITS.maxHook} ký tự`);
	}

	const usedScenes = new Set<string>();
	spec.lines.forEach((line, li) => {
		const at = `Câu ${li + 1}`;
		const text = words(line.text);
		if (text.length > LIMITS.maxLineWords) errors.push(`${at} dài ${text.length} chữ, tối đa ${LIMITS.maxLineWords}`);
		if (!/[.!?…]$/.test(line.text.trim())) line.text = `${line.text.trim()}.`;

		let min = 0;
		(line.beats ?? []).forEach((beat, bi) => {
			const b = `${at}, beat ${bi + 1}`;
			if (beat.from) {
				const pos = findPhrase(text, beat.from, min);
				if (pos < 0) errors.push(`${b}: "from": "${beat.from}" không có trong câu (hoặc sai thứ tự)`);
				else if (bi === 0) delete beat.from;
				else min = pos + 1;
			}
			if (bi === 0) min = 1;
			if (beat.label && beat.label.length > LIMITS.maxLabel) {
				beat.label = beat.label.slice(0, LIMITS.maxLabel).trim();
				warnings.push(`${b}: nhãn quá dài, tự rút gọn`);
			}
			if (beat.scene && !VALID_SCENES.has(beat.scene)) {
				warnings.push(`${b}: scene "${beat.scene}" không hợp lệ, chuyển về narrator-stage`);
				beat.scene = 'narrator-stage';
			}
			if (beat.scene) usedScenes.add(beat.scene);

			const props: Prop[] = [];
			for (const p of beat.props ?? []) {
				const fixed = fixIcon(p.icon, b, warnings);
				if (!fixed) continue;
				props.push({...p, icon: fixed, count: p.count ? Math.min(9, Math.max(1, Math.round(p.count))) : undefined});
			}
			beat.props = props;

			if (beat.visualData?.cards) {
				beat.visualData.cards = beat.visualData.cards.map((c) => ({
					...c,
					icon: fixIcon(c.icon, `${b} card`, warnings),
				}));
			}
			if (beat.visualData?.flowSteps) {
				beat.visualData.flowSteps = beat.visualData.flowSteps.map((s) => ({
					...s,
					icon: fixIcon(s.icon, `${b} flowStep`, warnings),
				}));
			}
			if (beat.visualData?.compare) {
				beat.visualData.compare.leftIcon = fixIcon(beat.visualData.compare.leftIcon, `${b} compare-left`, warnings);
				beat.visualData.compare.rightIcon = fixIcon(beat.visualData.compare.rightIcon, `${b} compare-right`, warnings);
			}
			const cueItems = [
				...(beat.visualData?.cards ?? []).map((c) => c.cueWord),
				...(beat.visualData?.flowSteps ?? []).map((s) => s.cueWord),
				...(beat.visualData?.dossier?.lines ?? []).map((l) => l.cueWord),
				...(beat.visualData?.stat?.bars ?? []).map((x) => x.cueWord),
				...(beat.visualData?.messages ?? []).map((m) => m.cueWord),
			].filter((x): x is string => Boolean(x));
			for (const cw of cueItems) {
				if (findPhrase(text, cw, 0) < 0) warnings.push(`${b}: cueWord "${cw}" không khớp trong câu thoại`);
			}
		});

		if ((line.beats?.length ?? 0) > 1 && line.beats!.slice(1).some((b) => !b.from)) {
			warnings.push(`${at}: có beat thiếu "from", engine tự chia`);
		}
	});

	if (usedScenes.size < 3 && spec.lines.length >= 6) {
		warnings.push(`Chỉ dùng ${usedScenes.size} loại cảnh — nên đa dạng từ 4 loại scene trở lên`);
	}

	return {errors, warnings, words: total};
};
