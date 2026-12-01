// Từ VideoSpec ra MP4 (chạy trong packages/video):
//   node scripts/render.ts [spec.json] [--out out/short.mp4] [--engine vieneu|f5|edge] [--ref-audio path] [--hwaccel auto|nvenc|cpu]
//   node scripts/render.ts [spec.json] --stills [--frames 0,45]
//   node scripts/render.ts [spec.json] --voice-only
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join, resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {buildTimeline} from '../src/timeline.ts';
import type {Manifest} from '../src/types.ts';

const {values, positionals} = parseArgs({
	allowPositionals: true,
	options: {
		out: {type: 'string', default: 'out/short.mp4'},
		stills: {type: 'boolean', default: false},
		'safe-zone-guide': {type: 'boolean', default: false},
		frames: {type: 'string'},
		'voice-only': {type: 'boolean', default: false},
		'force-voice': {type: 'boolean', default: false},
		engine: {type: 'string', default: process.env.VIUP_TTS_ENGINE ?? 'vieneu'},
		voice: {type: 'string', default: process.env.VIUP_TTS_VOICE ?? 'vieneu-default'},
		rate: {type: 'string', default: '+12%'},
		'ref-audio': {type: 'string'},
		device: {type: 'string', default: 'auto'},
		hwaccel: {type: 'string', default: 'auto'},
	},
});

const spec = positionals[0] ?? 'spec.json';
const SFX = [
	'whoosh',
	'whoosh-soft',
	'pop',
	'boing',
	'ding',
	'scratch',
	'vine-boom',
	'sub-drop',
	'riser',
	'glitch',
	'typing',
	'record-scratch',
	'shutter',
	'tick',
	'radar-ping',
	'paper-slide',
];
const DEFAULT_MOOD = 'mystery';

const findBin = (name: string, extraDirs: string[]): string => {
	for (const dir of extraDirs) {
		const candidate = join(dir, process.platform === 'win32' ? `${name}.exe` : name);
		if (existsSync(candidate)) return candidate;
	}
	return name;
};

const localBin = join(homedir(), '.local', 'bin');
const wingetLinks = join(homedir(), 'AppData', 'Local', 'Microsoft', 'WinGet', 'Links');
const uvBin = findBin('uv', [localBin]);
const ffmpegBin = findBin('ffmpeg', [wingetLinks]);
const npxBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const ttsDir = resolve('../../tools/tts');
const ttsVenvPy = join(ttsDir, process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python');

const run = (cmd: string, args: string[]) => {
	const r = spawnSync(cmd, args, {
		stdio: 'inherit',
		shell: process.platform === 'win32' && cmd.endsWith('.cmd'),
		env: {...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8'},
	});
	if (r.status !== 0) {
		console.error(`Lỗi khi chạy: ${cmd} ${args.join(' ')}`);
		process.exit(r.status ?? 1);
	}
};

const runTts = (specPath: string) => {
	const ttsArgs = [
		'../../tools/tts/make_voice.py',
		specPath,
		'--out',
		'public',
		'--engine',
		values.engine,
		'--voice',
		values.voice,
		`--rate=${values.rate}`,
		'--device',
		values.device,
		...(values['ref-audio'] ? ['--ref-audio', resolve(values['ref-audio'])] : []),
	];
	if (existsSync(ttsVenvPy)) {
		run(ttsVenvPy, ttsArgs);
	} else {
		run(uvBin, ['run', '--project', ttsDir, ...ttsArgs]);
	}
};

const runMusicTool = (scriptRel: string, toolArgs: string[]) => {
	if (existsSync(ttsVenvPy)) run(ttsVenvPy, [scriptRel, ...toolArgs]);
	else run(uvBin, ['run', scriptRel, ...toolArgs]);
};

const hasNvenc = (): boolean => {
	if (values.hwaccel === 'cpu') return false;
	const check = spawnSync(ffmpegBin, ['-hide_banner', '-encoders'], {encoding: 'utf8'});
	return check.status === 0 && check.stdout.includes('h264_nvenc');
};

type ManifestWithSource = Manifest & {
	source?: {sha1: string; engine?: string; voice: string; rate: string; refAudio?: string | null};
};

const readManifest = (): ManifestWithSource => JSON.parse(readFileSync('public/manifest.json', 'utf8'));

if (!existsSync(spec)) {
	console.error(`Không thấy ${spec}`);
	process.exit(1);
}

// 1. Giọng đọc + mốc thời gian từng từ
const sha1 = createHash('sha1').update(readFileSync(spec)).digest('hex');
const old = existsSync('public/manifest.json') ? readManifest() : null;
const refAudioResolved = values['ref-audio'] ? resolve(values['ref-audio']) : null;
const fresh =
	old?.source?.sha1 === sha1 &&
	old.source.engine === values.engine &&
	old.source.voice === values.voice &&
	old.source.rate === values.rate &&
	(old.source.refAudio ?? null) === refAudioResolved;

const patchable = () => {
	if (
		!old?.source ||
		old.source.engine !== values.engine ||
		old.source.voice !== values.voice ||
		old.source.rate !== values.rate ||
		(old.source.refAudio ?? null) !== refAudioResolved ||
		!spec.endsWith('.json')
	)
		return false;
	const next = JSON.parse(readFileSync(spec, 'utf8'));
	const same =
		next.lines?.length === old.lines.length &&
		next.lines.every(
			(l: {text: string; speaker?: string}, i: number) =>
				l.text === old.lines[i].text && (l.speaker ?? 'crab') === (old.lines[i].speaker ?? 'crab'),
		) &&
		JSON.stringify(next.guest?.voice ?? null) === JSON.stringify(old.guest?.voice ?? null);
	if (!same) return false;
	const {lines, ...rest} = next;
	const patched = {
		...old,
		hook: rest.hook ?? null,
		mood: rest.mood ?? null,
		music: rest.music ?? null,
		stylePack: rest.stylePack ?? null,
		captionPreset: rest.captionPreset ?? null,
		beatSync: rest.beatSync ?? null,
		guest: rest.guest ?? null,
		source: {...old.source, sha1},
		lines: old.lines.map((l, i) => ({
			emotion: 'binhthuong',
			...lines[i],
			start: l.start,
			end: l.end,
			words: l.words,
		})),
	};
	writeFileSync('public/manifest.json', JSON.stringify(patched));
	return true;
};

if (fresh && !values['force-voice']) console.log('Giọng đọc đã khớp spec, bỏ qua TTS');
else if (!values['force-voice'] && patchable()) console.log('Lời thoại không đổi, chỉ cập nhật beat/hình trong manifest');
else runTts(spec);

if (spec.endsWith('.json')) {
	const rawSpec = JSON.parse(readFileSync(spec, 'utf8'));
	const m = readManifest();
	const updated: ManifestWithSource = {
		...m,
		title: rawSpec.title ?? null,
		stylePack: rawSpec.stylePack ?? null,
		captionPreset: rawSpec.captionPreset ?? null,
		beatSync: rawSpec.beatSync ?? null,
	};
	writeFileSync('public/manifest.json', JSON.stringify(updated));
}

// 2. Icon minh hoạ
run('node', ['scripts/icons.ts', 'sync']);
if (values['voice-only']) process.exit(0);

// 3. SFX + nhạc nền theo mood + nạp beatGrid (*.beats.json)
if (SFX.some((s) => !existsSync(`public/sfx/${s}.mp3`))) runMusicTool('../../tools/music/make_sfx.py', ['public/sfx']);
let manifest = readManifest();
const mood = manifest.mood ?? DEFAULT_MOOD;
const music = manifest.music ?? `music/${mood}.mp3`;
const beatsFile = `public/${music.replace(/\.mp3$/i, '.beats.json')}`;
if (!existsSync(`public/${music}`)) {
	if (manifest.music) {
		console.error(`Không thấy nhạc nền public/${music}`);
		process.exit(1);
	}
	runMusicTool('../../tools/music/make_loop.py', [`public/${music}`, '--mood', mood, '--seed', '1']);
} else if (!manifest.music && !existsSync(beatsFile)) {
	runMusicTool('../../tools/music/make_loop.py', [`public/${music}`, '--mood', mood, '--seed', '1']);
}
if (existsSync(beatsFile)) {
	try {
		const beatGrid = JSON.parse(readFileSync(beatsFile, 'utf8'));
		manifest = {...manifest, beatGrid};
		writeFileSync('public/manifest.json', JSON.stringify(manifest));
	} catch {}
}

// 4. Render MP4 (GPU ANGLE rasterizer + NVENC TikTok optimal encode, fallback libx264)
if (!values.stills) {
	const useNvenc = hasNvenc();
	const useGpuGl = values.hwaccel !== 'cpu';
	const rawOut = values.out.replace(/\.mp4$/, '.raw.mp4');
	run(npxBin, [
		'remotion',
		'render',
		'Short',
		rawOut,
		`--hardware-acceleration=${useGpuGl ? 'if-possible' : 'disable'}`,
		...(useGpuGl ? ['--gl=angle'] : []),
		...(useNvenc ? ['--x264-preset=ultrafast', '--crf=14'] : []),
	]);
	const encodeArgs = useNvenc
		? ['-c:v', 'h264_nvenc', '-preset', 'p5', '-cq', '20', '-b:v', '6M', '-maxrate', '8M']
		: ['-c:v', 'libx264', '-preset', 'medium', '-crf', '18'];
	const enc = spawnSync(
		ffmpegBin,
		['-v', 'error', '-y', '-i', rawOut, ...encodeArgs, '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', values.out],
		{stdio: 'inherit'},
	);
	if (enc.status === 0) {
		rmSync(rawOut, {force: true});
		console.log(`✓ Encode TikTok MP4 (${useNvenc ? 'GPU h264_nvenc' : 'CPU libx264'}): ${values.out}`);
	} else {
		if (useNvenc) {
			console.warn('⚠ h264_nvenc lỗi, fallback sang libx264...');
			const fb = spawnSync(
				ffmpegBin,
				['-v', 'error', '-y', '-i', rawOut, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', values.out],
				{stdio: 'inherit'},
			);
			if (fb.status === 0) rmSync(rawOut, {force: true});
			else renameSync(rawOut, values.out);
		} else {
			renameSync(rawOut, values.out);
		}
	}
	if (manifest.title) run(npxBin, ['remotion', 'still', 'Short', values.out.replace(/\.mp4$/, '.jpg'), '--frame=0', '--image-format=jpeg']);
	process.exit(0);
}

const {bundle} = await import('@remotion/bundler');
const {renderStill, selectComposition} = await import('@remotion/renderer');
const serveUrl = await bundle({entryPoint: 'src/index.ts'});
const stillInputProps = {showSafeZone: values['safe-zone-guide']};
const composition = await selectComposition({serveUrl, id: 'Short', inputProps: stillInputProps});
const {scenes} = buildTimeline(manifest, composition.durationInFrames);
const frames = values.frames
	? values.frames.split(',').map(Number)
	: [...(manifest.title ? [0] : []), ...scenes.map((s) => Math.min(s.to - 1, s.from + Math.max(10, Math.round((s.to - s.from) * 0.6))))];
rmSync('out/stills', {recursive: true, force: true});
mkdirSync('out/stills', {recursive: true});
for (const [k, frame] of frames.entries()) {
	const output = `out/stills/s${String(k).padStart(2, '0')}.png`;
	await renderStill({
		composition,
		serveUrl,
		frame,
		output,
		inputProps: {...composition.props, ...stillInputProps},
	});
	const s = scenes.findLast((x) => x.from <= frame);
	console.log(`${output} (f${frame})  ${s ? `cảnh ${s.index}: ${s.scene} / ${s.pose} / "${s.words.map((w) => w.text).join(' ')}"` : ''}`);
}
const cols = Math.min(5, frames.length);
run(ffmpegBin, [
	'-v',
	'error',
	'-y',
	'-i',
	'out/stills/s%02d.png',
	'-vf',
	`scale=270:480,tile=${cols}x${Math.ceil(frames.length / cols)}:padding=6:color=white`,
	'-frames:v',
	'1',
	'out/stills/sheet.png',
]);
console.log('Ảnh tổng quan: out/stills/sheet.png');
