// Phân tích video mẫu MP4 -> trích nhịp cắt cảnh + ref-sheet.png -> sinh file Style Pack *.motion.md
// Chạy: npm run analyze-ref -- path/to/video.mp4 --name my-style
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {homedir, tmpdir} from 'node:os';
import {basename, join, resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {createDb, findRepoRoot, loadEnv, migrateDb} from '@viup/core';
import {SHOT_RECIPES} from '@viup/video/recipes';
import {stylesDir} from '@viup/video/styles';
import type {Camera, CaptionPreset, Mood, Transition} from '@viup/video/types';
import {generateJson} from './agy.ts';

loadEnv();

const findFfmpegBin = (bin: 'ffmpeg' | 'ffprobe'): string => {
	const wingetLinks = join(homedir(), 'AppData', 'Local', 'Microsoft', 'WinGet', 'Links', `${bin}.exe`);
	if (process.platform === 'win32' && existsSync(wingetLinks)) return wingetLinks;
	return bin;
};

export type AnalyzeRefResult = {
	name: string;
	stylePath: string;
	refSheetPath: string;
	durationSec: number;
	totalCuts: number;
	avgCutSec: number;
};

const SCHEMA = {
	type: 'object',
	properties: {
		displayName: {type: 'string'},
		mood: {type: 'string', enum: ['mystery', 'curious', 'eerie', 'funny', 'mindblown']},
		captionPreset: {type: 'string', enum: ['neon-pop', 'box-highlight', 'mystery-glow', 'comic-slam']},
		preferredRecipes: {type: 'array', items: {type: 'string'}, minItems: 4, maxItems: 8},
		preferredCameras: {
			type: 'array',
			items: {
				type: 'string',
				enum: ['wide', 'closeup', 'pan-left', 'pan-right', 'zoom-punch', 'shake', 'dolly-in', 'dolly-out', 'dutch-tilt', 'whip-push', 'handheld-breath'],
			},
			minItems: 3,
			maxItems: 5,
		},
		preferredTransitions: {
			type: 'array',
			items: {type: 'string', enum: ['cut', 'slide', 'zoom', 'flash', 'spin', 'whip-left', 'whip-right', 'iris', 'glitch-cut', 'wipe-up']},
			minItems: 3,
			maxItems: 5,
		},
		markdownBody: {type: 'string', description: 'Hướng dẫn đạo diễn tiếng Việt (Không khí, Nhịp cắt, Quy tắc hình ảnh, Tránh)'},
	},
	required: ['displayName', 'mood', 'captionPreset', 'preferredRecipes', 'preferredCameras', 'preferredTransitions', 'markdownBody'],
};

export const analyzeReferenceVideo = async (
	videoPath: string,
	opts?: {name?: string; saveSheetTo?: string},
): Promise<AnalyzeRefResult> => {
	const absVideo = resolve(videoPath);
	if (!existsSync(absVideo)) throw new Error(`Không thấy file video mẫu: ${absVideo}`);

	const ffmpeg = findFfmpegBin('ffmpeg');
	const ffprobe = findFfmpegBin('ffprobe');

	const probe = spawnSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', absVideo], {
		encoding: 'utf8',
		windowsHide: true,
	});
	const durationSec = Math.max(1, Number(probe.stdout.trim()) || 30);

	// Trích cắt cảnh bằng FFmpeg scene detection
	const workDir = join(tmpdir(), `viup-ref-${Date.now()}`);
	mkdirSync(workDir, {recursive: true});

	const detect = spawnSync(
		ffmpeg,
		['-v', 'info', '-i', absVideo, '-vf', "select='gt(scene,0.32)',showinfo", '-f', 'null', '-'],
		{encoding: 'utf8', windowsHide: true},
	);
	const timestamps: number[] = [0];
	for (const line of `${detect.stderr ?? ''}\n${detect.stdout ?? ''}`.split(/\r?\n/)) {
		const m = line.match(/pts_time:([0-9.]+)/);
		if (m) timestamps.push(Number(m[1]));
	}

	const totalCuts = Math.max(1, timestamps.length);
	const avgCutSec = Number((durationSec / totalCuts).toFixed(2));

	// Trích tối đa 8 keyframes rải đều theo video để ghép ref-sheet.png
	const maxFrames = 8;
	const interval = Math.max(0.5, durationSec / maxFrames);
	spawnSync(
		ffmpeg,
		['-v', 'error', '-y', '-i', absVideo, '-vf', `fps=1/${interval.toFixed(2)},scale=270:480:force_original_aspect_ratio=decrease,pad=270:480:(ow-iw)/2:(oh-ih)/2`, '-frames:v', String(maxFrames), join(workDir, 'k%02d.png')],
		{windowsHide: true},
	);
	const frameFiles = readdirSync(workDir)
		.filter((f) => /^k\d+\.png$/.test(f))
		.sort();
	const cols = Math.min(4, Math.max(1, frameFiles.length));
	const rows = Math.max(1, Math.ceil(frameFiles.length / cols));
	const outSheet = opts?.saveSheetTo ? resolve(opts.saveSheetTo) : join(findRepoRoot(), 'data', 'ref-sheets', `${opts?.name || 'ref'}.png`);
	mkdirSync(join(outSheet, '..'), {recursive: true});
	if (frameFiles.length > 0) {
		spawnSync(
			ffmpeg,
			['-v', 'error', '-y', '-i', join(workDir, 'k%02d.png'), '-vf', `tile=${cols}x${rows}:padding=6:color=white`, '-frames:v', '1', outSheet],
			{windowsHide: true},
		);
	}
	rmSync(workDir, {recursive: true, force: true});

	const db = createDb();
	await migrateDb(db);
	const validRecipes = SHOT_RECIPES.map((r) => `${r.id}: ${r.name}`).join('\n');
	const styleSlug = (opts?.name || basename(absVideo).replace(/\.[^.]+$/, ''))
		.toLowerCase()
		.replace(/[^a-z0-9-]+/g, '-')
		.replace(/^-|-$/g, '') || 'custom-ref';

	const lowCut = Math.max(1.0, Number((avgCutSec * 0.8).toFixed(1)));
	const highCut = Math.max(lowCut + 0.5, Number((avgCutSec * 1.2).toFixed(1)));

	const out = await generateJson<{
		displayName: string;
		mood: Mood;
		captionPreset: CaptionPreset;
		preferredRecipes: string[];
		preferredCameras: Camera[];
		preferredTransitions: Transition[];
		markdownBody: string;
	}>(db, {
		tier: 'high',
		system:
			'Bạn là Motion Designer phân tích video tham chiếu thành Style Pack Motion.md cho studio làm video 2D/2.5D TikTok tiếng Việt.',
		prompt: `Phân tích video tham chiếu "${basename(absVideo)}":
- Thời lượng: ${durationSec.toFixed(1)}s
- Số cú cắt phát hiện được: ${totalCuts} (nhịp cắt trung bình ~${avgCutSec}s/cảnh)
- Ảnh tổng hợp các khung hình mẫu (nếu công cụ đọc được ảnh hãy xem thêm): ${outSheet}

Hãy chọn bộ recipe, camera, transition và viết hướng dẫn markdownBody phù hợp với nhịp cắt ${lowCut}-${highCut}s.
Danh sách Shot Recipes hợp lệ:
${validRecipes}`,
		schema: SCHEMA,
	});

	const recipeSet = new Set(SHOT_RECIPES.map((r) => r.id));
	const cleanRecipes = out.preferredRecipes.filter((id) => recipeSet.has(id));
	const finalRecipes = cleanRecipes.length ? cleanRecipes : ['hook-impact-slam', 'setup-host-spotlight', 'explainer-causal-flow', 'cta-debate-question'];

	const md = `---
id: ${styleSlug}
name: ${out.displayName}
mood: ${out.mood}
captionPreset: ${out.captionPreset}
cutCadenceSec: [${lowCut}, ${highCut}]
preferredRecipes:
${finalRecipes.map((r) => `  - ${r}`).join('\n')}
preferredCameras: [${out.preferredCameras.join(', ')}]
preferredTransitions: [${out.preferredTransitions.join(', ')}]
beatSync: true
---

${out.markdownBody.trim()}
`;

	const stylePath = join(stylesDir(), `${styleSlug}.motion.md`);
	writeFileSync(stylePath, md, 'utf8');
	return {name: styleSlug, stylePath, refSheetPath: outSheet, durationSec, totalCuts, avgCutSec};
};

if (process.argv[1] && resolve(process.argv[1]).endsWith('analyze-ref.ts')) {
	const {values, positionals} = parseArgs({
		allowPositionals: true,
		options: {name: {type: 'string'}, sheet: {type: 'string'}},
	});
	const target = positionals[0];
	if (!target) {
		console.log('Cách dùng: npm run analyze-ref -- path/to/reference.mp4 [--name my-style]');
		process.exit(1);
	}
	const res = await analyzeReferenceVideo(target, {name: values.name, saveSheetTo: values.sheet});
	console.log(`✓ Đã tạo Style Pack: ${res.stylePath}`);
	console.log(`  Ref sheet: ${res.refSheetPath} (${res.totalCuts} cuts, ~${res.avgCutSec}s/cut)`);
}
