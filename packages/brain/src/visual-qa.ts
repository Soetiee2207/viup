// Visual QA & Auto-Fix Loop (kiểu GiveMotion):
// 1. Deterministic layout pre-check (0ms)
// 2. Render stills kèm --safe-zone-guide -> sheet.png
// 3. AI (agy) kiểm tra sheet.png & metadata từng cảnh -> chấm 5 tiêu chí + sinh JSON patches -> tự sửa tối đa 2 vòng.
import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {findRepoRoot, readStudioSettings, type Db} from '@viup/core';
import {getRecipe, SHOT_RECIPES} from '@viup/video/recipes';
import type {Beat, Camera, VideoSpec} from '@viup/video/types';
import {generateJson} from './agy.ts';
import {norm, words} from './validate.ts';

export type VisualCriterion = 'safe_zone' | 'overlap' | 'readability' | 'visual_density' | 'variety';

export type VisualFinding = {
	sceneIndex: number;
	severity: 'high' | 'medium' | 'low';
	issue: string;
};

export type VisualPatch = {
	lineIndex: number;
	beatIndex: number;
	action: 'shorten-label' | 'shorten-badge' | 'trim-cards' | 'change-recipe' | 'change-camera' | 'trim-cta';
	value?: string;
};

export type VisualQaRound = {
	round: number;
	deterministicIssues: string[];
	scores: Record<VisualCriterion, number>;
	findings: VisualFinding[];
	patchesApplied: VisualPatch[];
	pass: boolean;
};

export type VisualQaResult = {
	pass: boolean;
	spec: VideoSpec;
	sheetPath: string | null;
	rounds: VisualQaRound[];
	summary: string;
};

const CRITERIA: VisualCriterion[] = ['safe_zone', 'overlap', 'readability', 'visual_density', 'variety'];

const SCHEMA = {
	type: 'object',
	properties: {
		scores: {
			type: 'object',
			properties: Object.fromEntries(CRITERIA.map((c) => [c, {type: 'integer', minimum: 1, maximum: 5}])),
			required: CRITERIA,
		},
		findings: {
			type: 'array',
			items: {
				type: 'object',
				properties: {
					sceneIndex: {type: 'integer', minimum: 1},
					severity: {type: 'string', enum: ['high', 'medium', 'low']},
					issue: {type: 'string'},
				},
				required: ['sceneIndex', 'severity', 'issue'],
			},
		},
		patches: {
			type: 'array',
			items: {
				type: 'object',
				properties: {
					lineIndex: {type: 'integer', minimum: 0},
					beatIndex: {type: 'integer', minimum: 0},
					action: {
						type: 'string',
						enum: ['shorten-label', 'shorten-badge', 'trim-cards', 'change-recipe', 'change-camera', 'trim-cta'],
					},
					value: {type: 'string'},
				},
				required: ['lineIndex', 'beatIndex', 'action'],
			},
		},
	},
	required: ['scores', 'findings', 'patches'],
};

const clampText = (s: string, max: number) => (s.length <= max ? s : `${s.slice(0, max - 1).trim()}…`);

const hasPhraseInText = (text: string, phrase: string) => {
	const lineTokens = words(text).map(norm);
	const want = words(phrase).map(norm);
	if (!want.length) return true;
	for (let i = 0; i + want.length <= lineTokens.length; i++) {
		if (want.every((w, k) => lineTokens[i + k] === w)) return true;
	}
	return false;
};

export const runDeterministicLayoutCheck = (spec: VideoSpec): {issues: string[]; patches: VisualPatch[]} => {
	const issues: string[] = [];
	const patches: VisualPatch[] = [];
	let prevRecipe = '';

	spec.lines.forEach((line, li) => {
		(line.beats ?? []).forEach((beat, bi) => {
			const tag = `Câu ${li + 1} beat ${bi + 1}`;
			if (beat.label && beat.label.length > 26) {
				issues.push(`${tag}: label "${beat.label}" quá 26 ký tự, dễ tràn khung.`);
				patches.push({lineIndex: li, beatIndex: bi, action: 'shorten-label', value: clampText(beat.label, 24)});
			}
			if (beat.visualData?.badge && beat.visualData.badge.length > 26) {
				issues.push(`${tag}: badge "${beat.visualData.badge}" quá 26 ký tự.`);
				patches.push({lineIndex: li, beatIndex: bi, action: 'shorten-badge', value: clampText(beat.visualData.badge, 24)});
			}
			if (beat.visualData?.cards && beat.visualData.cards.length > 4) {
				issues.push(`${tag}: có ${beat.visualData.cards.length} cards (tối đa 4).`);
				patches.push({lineIndex: li, beatIndex: bi, action: 'trim-cards'});
			}
			if (beat.visualData?.flowSteps && beat.visualData.flowSteps.length > 4) {
				issues.push(`${tag}: có ${beat.visualData.flowSteps.length} flowSteps (tối đa 4).`);
				patches.push({lineIndex: li, beatIndex: bi, action: 'trim-cards'});
			}
			if (beat.visualData?.ctaQuestion && beat.visualData.ctaQuestion.length > 90) {
				issues.push(`${tag}: ctaQuestion quá 90 ký tự.`);
				patches.push({lineIndex: li, beatIndex: bi, action: 'trim-cta', value: clampText(beat.visualData.ctaQuestion, 85)});
			}
			if (beat.recipe && beat.recipe === prevRecipe) {
				issues.push(`${tag}: lặp lại recipe "${beat.recipe}" liên tiếp.`);
			}
			if (beat.recipe) prevRecipe = beat.recipe;

			const cues = [
				...(beat.visualData?.cards ?? []).map((c) => c.cueWord),
				...(beat.visualData?.flowSteps ?? []).map((s) => s.cueWord),
				...(beat.visualData?.dossier?.lines ?? []).map((l) => l.cueWord),
				...(beat.visualData?.stat?.bars ?? []).map((b) => b.cueWord),
				...(beat.visualData?.messages ?? []).map((m) => m.cueWord),
			].filter((x): x is string => Boolean(x));
			for (const cw of cues) {
				if (!hasPhraseInText(line.text, cw)) {
					issues.push(`${tag}: cueWord "${cw}" không nằm trong lời thoại.`);
				}
			}
		});
	});

	return {issues, patches};
};

const VALID_CAMERAS = new Set<Camera>([
	'wide',
	'closeup',
	'pan-left',
	'pan-right',
	'zoom-punch',
	'shake',
	'dolly-in',
	'dolly-out',
	'dutch-tilt',
	'whip-push',
	'handheld-breath',
]);

export const applyVisualPatches = (spec: VideoSpec, patches: VisualPatch[]): {nextSpec: VideoSpec; applied: VisualPatch[]} => {
	const nextSpec: VideoSpec = structuredClone(spec);
	const applied: VisualPatch[] = [];

	for (const p of patches) {
		const line = nextSpec.lines[p.lineIndex];
		const beat = line?.beats?.[p.beatIndex];
		if (!line || !beat) continue;

		if (p.action === 'shorten-label' && beat.label) {
			beat.label = (p.value || clampText(beat.label, 22)).slice(0, 26);
			applied.push(p);
		} else if (p.action === 'shorten-badge' && beat.visualData?.badge) {
			beat.visualData.badge = (p.value || clampText(beat.visualData.badge, 22)).slice(0, 26);
			applied.push(p);
		} else if (p.action === 'trim-cards' && beat.visualData) {
			if (beat.visualData.cards) {
				beat.visualData.cards = beat.visualData.cards.slice(0, 4).map((c) => ({
					...c,
					title: clampText(c.title, 26),
					note: c.note ? clampText(c.note, 52) : undefined,
				}));
			}
			if (beat.visualData.flowSteps) {
				beat.visualData.flowSteps = beat.visualData.flowSteps.slice(0, 4).map((s) => ({
					...s,
					title: clampText(s.title, 26),
					note: s.note ? clampText(s.note, 52) : undefined,
				}));
			}
			applied.push(p);
		} else if (p.action === 'trim-cta' && beat.visualData?.ctaQuestion) {
			beat.visualData.ctaQuestion = (p.value || clampText(beat.visualData.ctaQuestion, 85)).slice(0, 90);
			applied.push(p);
		} else if (p.action === 'change-camera' && p.value && VALID_CAMERAS.has(p.value as Camera)) {
			beat.camera = p.value as Camera;
			applied.push(p);
		} else if (p.action === 'change-recipe' && p.value) {
			const rec = getRecipe(p.value);
			if (rec) {
				beat.recipe = rec.id;
				beat.scene = rec.scene;
				beat.camera = rec.defaultCamera;
				applied.push(p);
			}
		}
	}
	return {nextSpec, applied};
};

const renderStillsWithGuide = (specPath: string, opts?: {engine?: string; voice?: string; device?: string; refAudio?: string; onLog?: (l: string) => void}): Promise<string> =>
	new Promise((resolvePromise, rejectPromise) => {
		const root = findRepoRoot();
		const videoDir = join(root, 'packages', 'video');
		const studio = readStudioSettings();
		const args = [
			'scripts/render.ts',
			specPath,
			'--stills',
			'--safe-zone-guide',
			'--engine',
			opts?.engine || studio.tts.engine,
			'--voice',
			opts?.voice || studio.tts.voice,
			'--device',
			opts?.device || studio.tts.device,
			...(opts?.refAudio ?? studio.tts.refAudio ? ['--ref-audio', String(opts?.refAudio ?? studio.tts.refAudio)] : []),
		];
		const child = spawn(process.execPath, args, {cwd: videoDir, windowsHide: true});
		let errTail = '';
		const onLine = (buf: Buffer) => {
			for (const l of buf.toString('utf8').split(/\r?\n/)) {
				const t = l.trim();
				if (t) {
					errTail = t;
					opts?.onLog?.(t);
				}
			}
		};
		child.stdout.on('data', onLine);
		child.stderr.on('data', onLine);
		child.on('error', rejectPromise);
		child.on('close', (code) => {
			if (code === 0) resolvePromise(join(videoDir, 'out', 'stills', 'sheet.png'));
			else rejectPromise(new Error(`Render stills lỗi (mã ${code}): ${errTail}`));
		});
	});

const describeScenes = (spec: VideoSpec): string => {
	const rows: string[] = [];
	let idx = 1;
	spec.lines.forEach((line, li) => {
		const beats: Beat[] = line.beats?.length ? line.beats : [{scene: 'narrator-stage'}];
		beats.forEach((b, bi) => {
			rows.push(
				`#${String(idx++).padStart(2, '0')} [line ${li}, beat ${bi}] scene=${b.scene ?? 'auto'} recipe=${b.recipe ?? '-'} label="${b.label ?? ''}" badge="${b.visualData?.badge ?? ''}" cta="${b.visualData?.ctaQuestion ?? ''}" text="${line.text}"`,
			);
		});
	});
	return rows.join('\n');
};

export const runVisualQa = async (
	db: Db,
	initialSpec: VideoSpec,
	opts?: {
		specFilePrefix?: string;
		maxRounds?: number;
		tts?: {engine?: string; voice?: string; device?: string; refAudio?: string};
		onLog?: (line: string) => void;
	},
): Promise<VisualQaResult> => {
	const root = findRepoRoot();
	const specsDir = join(root, 'packages', 'video', 'out', 'specs');
	mkdirSync(specsDir, {recursive: true});
	const maxRounds = Math.min(2, Math.max(1, opts?.maxRounds ?? 2));

	let currentSpec = structuredClone(initialSpec);
	const rounds: VisualQaRound[] = [];
	let lastSheetPath: string | null = null;
	const validRecipeIds = SHOT_RECIPES.map((r) => r.id).join(', ');

	for (let round = 1; round <= maxRounds; round++) {
		opts?.onLog?.(`Visual QA vòng ${round}/${maxRounds}: kiểm tra bố cục...`);
		const det = runDeterministicLayoutCheck(currentSpec);
		if (det.patches.length > 0) {
			const res = applyVisualPatches(currentSpec, det.patches);
			currentSpec = res.nextSpec;
		}

		const specPath = join(specsDir, `${opts?.specFilePrefix ?? 'visual-qa'}.json`);
		writeFileSync(specPath, `${JSON.stringify(currentSpec, null, 2)}\n`, 'utf8');

		opts?.onLog?.(`Visual QA vòng ${round}/${maxRounds}: render stills --safe-zone-guide...`);
		try {
			lastSheetPath = await renderStillsWithGuide(specPath, {...opts?.tts, onLog: opts?.onLog});
		} catch (e) {
			opts?.onLog?.(`⚠ Không render được stills: ${(e as Error).message}`);
			rounds.push({
				round,
				deterministicIssues: det.issues,
				scores: {safe_zone: 4, overlap: 4, readability: 4, visual_density: 4, variety: 4},
				findings: det.issues.map((issue, idx) => ({sceneIndex: idx + 1, severity: 'medium', issue})),
				patchesApplied: det.patches,
				pass: det.issues.length === 0,
			});
			break;
		}

		let scores: Record<VisualCriterion, number> = {safe_zone: 4, overlap: 4, readability: 4, visual_density: 4, variety: 4};
		let findings: VisualFinding[] = [];
		let aiPatches: VisualPatch[] = [];

		try {
			opts?.onLog?.(`Visual QA vòng ${round}/${maxRounds}: AI kiểm tra ảnh sheet.png...`);
			const aiOut = await generateJson<{
				scores: Record<VisualCriterion, number>;
				findings: VisualFinding[];
				patches: VisualPatch[];
			}>(db, {
				tier: 'high',
				system: `Bạn là Visual QA Director cho video TikTok 9:16 2D.
Hãy kiểm tra ảnh tổng hợp sheet.png (mỗi ô đã gắn số #01, #02... và đường nét đứt màu hồng đánh dấu vùng cấm TikTok Safe Zone: 135px phải, 420px đáy, 120px trên).
Chấm điểm 1–5 cho: safe_zone, overlap, readability, visual_density, variety.
Nếu có lỗi cụ thể (label/badge quá dài tràn khung, chữ đè lên nhân vật, hoặc cảnh lặp đơn điệu), trả về patches để tự sửa spec. Nếu ảnh không có lỗi nghiêm trọng, giữ patches rỗng.`,
				prompt: `Đường dẫn ảnh stills tổng hợp cần kiểm tra (nếu công cụ đọc được ảnh hãy xem trực tiếp): ${lastSheetPath && existsSync(/*turbopackIgnore: true*/ lastSheetPath) ? lastSheetPath : '(không tìm thấy ảnh)'}

METADATA TỪNG CẢNH:
${describeScenes(currentSpec)}

Các lỗi quy tắc phát hiện trước:
${det.issues.length ? det.issues.join('\n') : '(không có)'}

Danh sách recipe hợp lệ nếu muốn đề xuất change-recipe: ${validRecipeIds}`,
				schema: SCHEMA,
			});
			scores = aiOut.scores;
			findings = aiOut.findings ?? [];
			aiPatches = aiOut.patches ?? [];
		} catch (e) {
			opts?.onLog?.(`⚠ AI Visual QA fallback sang chế độ heuristic: ${(e as Error).message.slice(0, 120)}`);
			findings = det.issues.map((issue, idx) => ({sceneIndex: idx + 1, severity: 'medium', issue}));
		}

		let appliedAi: VisualPatch[] = [];
		if (aiPatches.length > 0 && round < maxRounds) {
			const res = applyVisualPatches(currentSpec, aiPatches);
			currentSpec = res.nextSpec;
			appliedAi = res.applied;
			writeFileSync(specPath, `${JSON.stringify(currentSpec, null, 2)}\n`, 'utf8');
		}

		const minScore = Math.min(...CRITERIA.map((c) => scores[c] ?? 4));
		const pass = minScore >= 4 && det.issues.length === 0 && appliedAi.length === 0;
		rounds.push({
			round,
			deterministicIssues: det.issues,
			scores,
			findings,
			patchesApplied: [...det.patches, ...appliedAi],
			pass,
		});
		if (pass) break;
	}

	const last = rounds.at(-1);
	const pass = Boolean(last?.pass);
	const totalPatched = rounds.reduce((n, r) => n + r.patchesApplied.length, 0);
	const summary = pass
		? `Visual QA ĐẠT sau ${rounds.length} vòng (đã tự chỉnh ${totalPatched} điểm).`
		: `Visual QA hoàn tất ${rounds.length} vòng (${totalPatched} bản vá đã áp dụng, còn ${last?.findings.length ?? 0} lưu ý).`;

	return {pass, spec: currentSpec, sheetPath: lastSheetPath, rounds, summary};
};
