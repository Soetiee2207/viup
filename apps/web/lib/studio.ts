// Server-side Studio utilities: TTS voices, voice samples, music tracks, async render/stills/TTS runners.
import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join, resolve} from 'node:path';
import {captionText, suggestHooks} from '@viup/brain';
import {findRepoRoot, readStudioSettings, schema, videosRoot, voicesRoot, type Db} from '@viup/core';
import type {VideoSpec} from '@viup/video/types';
import {
	appendTaskLog,
	attachTaskCancel,
	createTask,
	failTask,
	finishTask,
	getTask,
	updateTask,
	type StudioTask,
} from './tasks';
import {localDate} from './viup';

export const root = findRepoRoot();
export const videoDir = join(root, 'packages', 'video');
export const stillsDir = join(videoDir, 'out', 'stills');
export const specsDir = join(videoDir, 'out', 'specs');
export const ttsPreviewDir = join(root, 'data', 'tts-preview');

export const VIENEU_VOICES = [
	{id: 'Thiện Minh', label: 'Thiện Minh (Nam · Bắc · Kể chuyện)'},
	{id: 'Hải Đăng', label: 'Hải Đăng (Nam · Bắc · Tự nhiên)'},
	{id: 'Thái Sơn', label: 'Thái Sơn (Nam · Nam · Kể chuyện)'},
	{id: 'Adam bựa', label: 'Adam bựa (Nam · Bắc · Hài hước)'},
	{id: 'Ngọc Linh', label: 'Ngọc Linh (Nữ · Bắc · Kể chuyện)'},
	{id: 'Thục Đoan', label: 'Thục Đoan (Nữ · Nam · Kể chuyện)'},
	{id: 'Đoan Trang', label: 'Đoan Trang (Nữ · Bắc · Tự nhiên)'},
	{id: 'Quỳnh Anh', label: 'Quỳnh Anh (Nữ · Bắc · Đọc truyện)'},
	{id: 'Mỹ Duyên', label: 'Mỹ Duyên (Nữ · Nam · Đọc truyện)'},
	{id: 'Đức Trí', label: 'Đức Trí (Nam · Nam · Đọc truyện)'},
	{id: 'Xuân Vĩnh', label: 'Xuân Vĩnh (Nam · Bắc · Tự nhiên)'},
];

export const EDGE_VOICES = [
	{id: 'vi-VN-NamMinhNeural', label: 'NamMinh (Edge-TTS Nam)'},
	{id: 'vi-VN-HoaiMyNeural', label: 'HoaiMy (Edge-TTS Nữ)'},
];

export const listVoiceSamples = (): {name: string; path: string}[] => {
	const dir = voicesRoot();
	if (!existsSync(dir)) return [];
	return readdirSync(dir)
		.filter((f) => /\.(wav|mp3|m4a|ogg)$/i.test(f))
		.sort()
		.map((name) => ({name, path: join(dir, name)}));
};

export const listMusicTracks = (): string[] => {
	const dir = join(videoDir, 'public', 'music');
	if (!existsSync(dir)) return [];
	return readdirSync(dir)
		.filter((f) => f.endsWith('.mp3'))
		.sort()
		.map((f) => `music/${f}`);
};

export const writeScriptSpec = (scriptId: number, spec: VideoSpec) => {
	mkdirSync(specsDir, {recursive: true});
	const specPath = join(specsDir, `${scriptId}-studio.json`);
	writeFileSync(specPath, `${JSON.stringify(spec, null, 2)}\n`, 'utf8');
	return specPath;
};

export const findTtsPython = () => {
	const venvPy = join(root, 'tools', 'tts', process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python');
	if (existsSync(venvPy)) return venvPy;
	const uvBin = join(homedir(), '.local', 'bin', process.platform === 'win32' ? 'uv.exe' : 'uv');
	return existsSync(uvBin) ? uvBin : 'uv';
};

// Runner bất đồng bộ dùng chung cho TTS Preview, Stills và CLI nền (tránh spawnSync khóa Event Loop).
const runAsyncTaskCommand = (
	task: StudioTask,
	cmd: string,
	args: string[],
	opts: {cwd: string; timeoutMs: number; onOutputLine?: (line: string) => void},
): Promise<void> =>
	new Promise((resolvePromise, rejectPromise) => {
		const child = spawn(/*turbopackIgnore: true*/ cmd, args, {
			cwd: opts.cwd,
			windowsHide: true,
			env: {...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8'},
		});
		let settled = false;
		const timer = setTimeout(() => {
			if (settled) return;
			settled = true;
			child.kill();
			rejectPromise(new Error(`Quá thời gian (${Math.round(opts.timeoutMs / 1000)}s)`));
		}, opts.timeoutMs);

		attachTaskCancel(task.id, () => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			child.kill();
			rejectPromise(new Error('Tiến trình đã bị hủy'));
		});

		const onChunk = (raw: Buffer) => {
			for (const line of raw.toString('utf8').split(/\r?\n/)) {
				const t = line.trim();
				if (!t) continue;
				appendTaskLog(task.id, t);
				opts.onOutputLine?.(t);
			}
		};

		child.stdout.on('data', onChunk);
		child.stderr.on('data', onChunk);
		child.on('error', (err) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			rejectPromise(err);
		});
		child.on('close', (code) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			if (code === 0) resolvePromise();
			else {
				const lastErr = task.logs.at(-1) || `Tiến trình lỗi (mã ${code})`;
				rejectPromise(new Error(lastErr));
			}
		});
	});

export const runTtsPreview = async (opts: {
	text: string;
	engine: string;
	voice: string;
	refAudio?: string;
	device: string;
}): Promise<string> => {
	mkdirSync(ttsPreviewDir, {recursive: true});
	const tmpSpec = join(ttsPreviewDir, 'preview-spec.json');
	writeFileSync(
		tmpSpec,
		JSON.stringify({
			title: 'Preview',
			lines: [{text: opts.text.trim(), speaker: 'host', emotion: 'binhthuong'}],
		}),
		'utf8',
	);
	const py = findTtsPython();
	const script = join(root, 'tools', 'tts', 'make_voice.py');
	const ttsArgs = [
		script,
		tmpSpec,
		'--out',
		ttsPreviewDir,
		'--engine',
		opts.engine,
		'--voice',
		opts.voice,
		'--device',
		opts.device,
		...(opts.refAudio ? ['--ref-audio', resolve(opts.refAudio)] : []),
	];
	const isUv = py.endsWith('uv') || py.endsWith('uv.exe');
	const task = createTask({
		type: 'tts',
		title: `Nghe thử giọng (${opts.engine} · ${opts.voice})`,
		stage: 'Đang tổng hợp giọng nói mẫu...',
		progress: 25,
	});
	try {
		await runAsyncTaskCommand(task, py, isUv ? ['run', '--project', join(root, 'tools', 'tts'), ...ttsArgs] : ttsArgs, {
			cwd: root,
			timeoutMs: 180_000,
		});
		finishTask(task.id, {stage: 'Đã tạo file nghe thử giọng'});
		return join(ttsPreviewDir, 'voice.wav');
	} catch (e) {
		failTask(task.id, e, 'Lỗi tạo giọng thử');
		throw e;
	}
};

export const runStillsForScript = async (
	scriptId: number,
	spec: VideoSpec,
	ttsOverride?: {engine?: string; voice?: string; refAudio?: string; device?: string},
) => {
	const specPath = writeScriptSpec(scriptId, spec);
	const studio = readStudioSettings();
	const engine = ttsOverride?.engine || studio.tts.engine;
	const voice = ttsOverride?.voice || studio.tts.voice;
	const device = ttsOverride?.device || studio.tts.device;
	const refAudio = ttsOverride?.refAudio ?? studio.tts.refAudio;

	const task = createTask({
		type: 'stills',
		title: `Storyboard Stills · #${scriptId} ${spec.title || ''}`.trim(),
		stage: 'Đang chạy TTS & chụp ảnh từng cảnh...',
		progress: 18,
		scriptId,
	});

	try {
		await runAsyncTaskCommand(
			task,
			process.execPath,
			[
				'scripts/render.ts',
				specPath,
				'--stills',
				'--engine',
				engine,
				'--voice',
				voice,
				'--device',
				device,
				...(refAudio ? ['--ref-audio', refAudio] : []),
			],
			{
				cwd: videoDir,
				timeoutMs: 300_000,
				onOutputLine: (line) => {
					if (/s\d+\.png/.test(line)) {
						updateTask(task.id, {stage: `Đang chụp ${line.split(' ')[0]}...`, progress: 72});
					}
				},
			},
		);
		const files = existsSync(stillsDir)
			? readdirSync(stillsDir)
					.filter((f) => /^s\d+\.png$/i.test(f))
					.sort()
			: [];
		finishTask(task.id, {stage: `Đã chụp xong ${files.length} cảnh`, href: `/studio/${scriptId}`});
		return {files, sheet: existsSync(join(stillsDir, 'sheet.png')) ? 'sheet.png' : null};
	} catch (e) {
		failTask(task.id, e, 'Lỗi chụp Storyboard Stills');
		throw e;
	}
};

export const getRenderJob = (id: string) => getTask(id);

const slug = (s: string) =>
	s
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/đ/gi, 'd')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
		.slice(0, 40) || 'video';

export const startRenderJob = (
	db: Db,
	opts: {
		scriptId: number;
		topic: string;
		format: string;
		spec: VideoSpec;
		ttsOverride?: {engine?: string; voice?: string; refAudio?: string; device?: string};
	},
): StudioTask => {
	const day = localDate();
	const dayDir = join(videosRoot(), day);
	mkdirSync(dayDir, {recursive: true});
	const existingCount = readdirSync(dayDir).filter((f) => f.endsWith('.mp4')).length;
	const base = `${existingCount + 1}-${slug(opts.spec.title || opts.topic)}`;
	const outPath = join(dayDir, `${base}.mp4`);
	const specPath = writeScriptSpec(opts.scriptId, opts.spec);

	const studio = readStudioSettings();
	const engine = opts.ttsOverride?.engine || studio.tts.engine;
	const voice = opts.ttsOverride?.voice || studio.tts.voice;
	const device = opts.ttsOverride?.device || studio.tts.device;
	const refAudio = opts.ttsOverride?.refAudio ?? studio.tts.refAudio;

	const task = createTask({
		type: 'render',
		title: `Render MP4 · #${opts.scriptId} ${opts.spec.title || opts.topic}`,
		stage: 'Đang tổng hợp giọng đọc & căn chỉnh từ...',
		progress: 12,
		scriptId: opts.scriptId,
		day,
		file: `${base}.mp4`,
	});

	const args = [
		'scripts/render.ts',
		specPath,
		'--out',
		outPath,
		'--engine',
		engine,
		'--voice',
		voice,
		'--device',
		device,
		'--hwaccel',
		studio.render.hwaccel,
		...(refAudio ? ['--ref-audio', refAudio] : []),
	];

	const child = spawn(/*turbopackIgnore: true*/ process.execPath, args, {
		cwd: videoDir,
		windowsHide: true,
		env: {...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8'},
	});
	attachTaskCancel(task.id, () => {
		child.kill();
	});

	const onLine = (raw: Buffer) => {
		for (const line of raw.toString('utf8').split(/\r?\n/)) {
			const t = line.trim();
			if (!t) continue;
			appendTaskLog(task.id, t);
			if (/^\[\d+\/\d+\]/.test(t)) {
				updateTask(task.id, {stage: 'Đang tạo giọng đọc VieNeu/TTS...', progress: Math.max(task.progress, 22)});
			} else if (t.startsWith('Xong (') || t.includes('Giọng đọc đã khớp')) {
				updateTask(task.id, {stage: 'Đang đồng bộ icon, SFX & đóng gói Remotion...', progress: Math.max(task.progress, 38)});
			} else if (t.includes('Rendered')) {
				const m = t.match(/Rendered\s+(\d+)\/(\d+)/);
				if (m) {
					const ratio = Number(m[1]) / Math.max(1, Number(m[2]));
					updateTask(task.id, {
						stage: `Đang render khung hình 2D (${m[1]}/${m[2]})...`,
						progress: Math.max(task.progress, Math.round(42 + ratio * 42)),
					});
				}
			} else if (t.includes('Encoded')) {
				updateTask(task.id, {stage: 'Đang encode MP4...', progress: Math.max(task.progress, 88)});
			} else if (t.includes('Encode TikTok MP4')) {
				updateTask(task.id, {stage: 'Đang xuất ảnh bìa & tạo caption TikTok...', progress: 94});
			}
		}
	};

	child.stdout.on('data', onLine);
	child.stderr.on('data', onLine);
	child.on('error', (err) => {
		failTask(task.id, err, 'Lỗi khởi chạy tiến trình render');
	});
	child.on('close', async (code) => {
		if (task.status === 'cancelled') return;
		if (code !== 0) {
			failTask(task.id, task.logs.at(-1) || `Render thất bại (mã ${code})`, 'Render thất bại');
			return;
		}
		try {
			const manifest = JSON.parse(readFileSync(join(videoDir, 'public', 'manifest.json'), 'utf8')) as {duration: number};
			await db.insert(schema.videos).values({scriptId: opts.scriptId, path: outPath, durationSec: manifest.duration});
			const title = opts.spec.title || opts.topic;
			const hooks = await suggestHooks(db, {title, topic: opts.topic, format: opts.format});
			const scriptText = opts.spec.lines.map((l) => l.text).join(' ');
			writeFileSync(
				join(dayDir, `${base}.txt`),
				captionText({day, topic: opts.topic, format: opts.format, title, script: scriptText, hooks}),
				'utf8',
			);
			finishTask(task.id, {
				stage: 'Hoàn tất video TikTok!',
				href: `/videos?day=${day}&file=${encodeURIComponent(`${base}.mp4`)}`,
			});
		} catch (e) {
			failTask(task.id, e, 'Lỗi tạo caption/lưu DB');
		}
	});

	return task;
};
