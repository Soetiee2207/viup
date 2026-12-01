// Render ảnh đại diện (378x672 PNG) cho toàn bộ 30+ Shot Recipes vào apps/web/public/previews/recipes/
// Chạy trong packages/video: node scripts/build-previews.ts [--force]
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join, resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {SHOT_RECIPES} from '../src/recipes/index.ts';
import type {Line, Manifest, Mood} from '../src/types.ts';

const {values} = parseArgs({options: {force: {type: 'boolean', default: false}}});

const outDir = resolve('../../apps/web/public/previews/recipes');
mkdirSync(outDir, {recursive: true});

// 1. Trích toàn bộ icon dùng trong SHOT_RECIPES ra public/icons/
const require = createRequire(import.meta.url);
type IconSet = {icons: Record<string, {body: string; width?: number; height?: number}>; width: number; height: number};
const iconSet: IconSet = JSON.parse(readFileSync(require.resolve('@iconify-json/fluent-emoji-flat/icons.json'), 'utf8'));
const usedIcons = new Set<string>();
const addIcon = (name?: string) => {
	if (name && iconSet.icons[name]) usedIcons.add(name);
};
for (const r of SHOT_RECIPES) {
	for (const p of r.sampleProps ?? []) addIcon(p.icon);
	for (const c of r.sampleVisualData?.cards ?? []) addIcon(c.icon);
	for (const f of r.sampleVisualData?.flowSteps ?? []) addIcon(f.icon);
	addIcon(r.sampleVisualData?.compare?.leftIcon);
	addIcon(r.sampleVisualData?.compare?.rightIcon);
}
mkdirSync('public/icons', {recursive: true});
for (const name of usedIcons) {
	const icon = iconSet.icons[name];
	const w = icon.width ?? iconSet.width;
	const h = icon.height ?? iconSet.height;
	writeFileSync(`public/icons/${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${icon.body}</svg>`);
}

// Đảm bảo có public/voice.wav và music/mystery.mp3 tối thiểu để Remotion Audio không 404 khi renderStill
if (!existsSync('public/manifest.json')) {
	throw new Error('Cần chạy ít nhất 1 lần stills/voice để có public/voice.wav & music trước khi build previews');
}

const catalogPath = join(outDir, 'catalog.json');
const existingCatalog: {recipes?: {id: string; hash?: string}[]} = existsSync(catalogPath)
	? JSON.parse(readFileSync(catalogPath, 'utf8'))
	: {};
const prevHashById = new Map((existingCatalog.recipes ?? []).map((r) => [r.id, r.hash ?? '']));

const hashRecipe = (r: (typeof SHOT_RECIPES)[number]) =>
	createHash('sha1')
		.update(
			JSON.stringify({
				id: r.id,
				scene: r.scene,
				defaultCamera: r.defaultCamera,
				moods: r.moods,
				sampleLabel: r.sampleLabel,
				sampleProps: r.sampleProps,
				sampleVisualData: r.sampleVisualData,
			}),
		)
		.digest('hex')
		.slice(0, 12);

const toRender = SHOT_RECIPES.filter((r) => {
	const h = hashRecipe(r);
	const pngPath = join(outDir, `${r.id}.png`);
	return values.force || !existsSync(pngPath) || prevHashById.get(r.id) !== h;
});

if (toRender.length > 0) {
	console.log(`• Đang render ${toRender.length}/${SHOT_RECIPES.length} Shot Recipe previews...`);
	const {bundle} = await import('@remotion/bundler');
	const {renderStill, selectComposition} = await import('@remotion/renderer');
	const serveUrl = await bundle({entryPoint: 'src/index.ts'});

	for (const r of toRender) {
		const fps = 30;
		const dur = 1.5;
		const mood: Mood = r.moods?.[0] ?? 'mystery';
		const labelWords = (r.sampleLabel || r.name).split(/\s+/).slice(0, 4);
		const step = dur / Math.max(1, labelWords.length);
		const words = labelWords.map((text, wi) => ({
			text,
			start: Number((wi * step).toFixed(3)),
			end: Number(((wi + 1) * step).toFixed(3)),
		}));
		const line: Line = {
			text: labelWords.join(' '),
			emotion: r.category === 'twist' ? 'hoanghot' : r.category === 'hook' ? 'ngacnhien' : 'binhthuong',
			speaker: 'host',
			pose: r.category === 'twist' ? 'mindblown' : r.category === 'hook' ? 'shock' : 'point',
			camera: r.defaultCamera,
			start: 0,
			end: dur,
			words,
			beats: [
				{
					recipe: r.id,
					scene: r.scene,
					camera: r.defaultCamera,
					transition: 'cut',
					sfx: 'none',
					label: r.sampleLabel,
					props: r.sampleProps,
					visualData: r.sampleVisualData,
				},
			],
		};

		const syntheticManifest: Manifest = {
			fps,
			duration: dur,
			title: null,
			hook: null,
			mood,
			music: `music/${mood}.mp3`,
			guest: r.scene === 'dialogue-stage' ? {name: 'Não Bộ', voice: 'tram', role: 'Chuyên gia'} : null,
			beatSync: false,
			lines: [line],
			envelope: Array.from({length: Math.ceil((dur + 1) * fps)}, () => 0.28),
		};

		const inputProps = {
			music: `music/${mood}.mp3`,
			musicVolume: 0,
			sfxVolume: 0,
			showSafeZone: false,
			manifest: syntheticManifest,
		};
		const composition = await selectComposition({serveUrl, id: 'Short', inputProps});
		const output = join(outDir, `${r.id}.png`);
		await renderStill({
			composition,
			serveUrl,
			frame: 28,
			output,
			scale: 0.35,
			inputProps,
		});
		console.log(`  ✓ ${r.id}.png`);
	}
} else {
	console.log(`✓ Toàn bộ ${SHOT_RECIPES.length} Shot Recipe previews đã mới nhất.`);
}

const catalog = {
	generatedAt: new Date().toISOString(),
	recipes: SHOT_RECIPES.map((r) => ({
		id: r.id,
		name: r.name,
		category: r.category,
		scene: r.scene,
		intent: r.intent,
		pitfalls: r.pitfalls,
		defaultCamera: r.defaultCamera,
		defaultTransition: r.defaultTransition,
		defaultSfx: r.defaultSfx,
		durationSec: r.durationSec,
		image: `/previews/recipes/${r.id}.png`,
		hash: hashRecipe(r),
	})),
};

writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
console.log(`✓ Đã ghi ${catalogPath} (${catalog.recipes.length} recipes)`);
