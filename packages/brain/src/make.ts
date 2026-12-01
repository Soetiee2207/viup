// Từ chủ đề ra MP4 TikTok:
//   npm run make -- "vì sao 3h sáng hay nghĩ lung tung" [--format dark-psych] [--date YYYY-MM-DD] [--no-render] [--stills]
//   npm run make -- --auto [--days 1]
//   npm run make -- --ideas [--discover]
//   npm run make -- --usage
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, relative} from 'node:path';
import {parseArgs} from 'node:util';
import {eq} from 'drizzle-orm';
import {createDb, ensureDefaultChannel, findRepoRoot, loadEnv, migrateDb, readStudioSettings, schema} from '@viup/core';
import {usage} from './agy.ts';
import {captionText, suggestHooks} from './captions.ts';
import {FORMATS} from './formats.ts';
import {discoverIdeas, listIdeas, nextIdea, planFormats, proposeAnglesFromInput} from './ideas.ts';
import {makeScript} from './pipeline.ts';
import {sourceFromText, type Source} from './source.ts';
import {crawlTrends, scrapeUrl} from './trends.ts';
import {runVisualQa} from './visual-qa.ts';

loadEnv();

const {values, positionals} = parseArgs({
	allowPositionals: true,
	options: {
		format: {type: 'string', default: 'weird-mystery'},
		style: {type: 'string'},
		'single-pass': {type: 'boolean', default: false},
		source: {type: 'string'},
		'no-render': {type: 'boolean', default: false},
		'visual-qa': {type: 'boolean', default: false},
		stills: {type: 'boolean', default: false},
		usage: {type: 'boolean', default: false},
		trends: {type: 'boolean', default: false},
		angles: {type: 'boolean', default: false},
		date: {type: 'string'},
		auto: {type: 'boolean', default: false},
		days: {type: 'string', default: '1'},
		ahead: {type: 'string'},
		ideas: {type: 'boolean', default: false},
		discover: {type: 'boolean', default: false},
	},
});

const db = createDb();
await migrateDb(db);
await ensureDefaultChannel(db);
const [channel] = await db.select().from(schema.channels).limit(1);

if (values.usage) {
	for (const u of await usage(db)) console.log(`${u.model}: ${u.day} lượt thành công, ${u.errors} lỗi hôm nay`);
	process.exit(0);
}

if (values.trends) {
	const {items, errors} = await crawlTrends({perSource: 5});
	for (const e of errors) console.warn(`⚠ ${e}`);
	for (const item of items) console.log(`[${item.origin}] (${item.sourceLabel}) ${item.title}\n   ${item.url}`);
	console.log(`\nTổng: ${items.length} mục từ nguồn thật.`);
	process.exit(0);
}

if (values.ideas) {
	if (values.discover) {
		console.log('• Đang quét Reddit, Google Trends VN & Wikipedia Unusual...');
		const {items, errors} = await crawlTrends({perSource: 6});
		for (const e of errors) console.warn(`  ⚠ ${e}`);
		console.log(`  Đã thu ${items.length} tin/bài thô.`);
		for (const f of Object.keys(FORMATS)) console.log(`• ${f}: thêm ${await discoverIdeas(db, {format: f, rawTrends: items})} ý tưởng`);
	}
	for (const i of await listIdeas(db))
		console.log(`${String(i.id).padStart(4)}  ${i.format.padEnd(14)} ${(i.score ?? 0).toFixed(1).padStart(4)}  ${i.status === 'selected' ? '[đang làm] ' : ''}${i.title}`);
	process.exit(0);
}

if (values.date && !/^\d{4}-\d{2}-\d{2}$/.test(values.date)) {
	console.log('--date phải có dạng YYYY-MM-DD, vd 2026-12-01');
	process.exit(1);
}

const root = findRepoRoot();
const videoDir = join(root, 'packages', 'video');
const videosDir = join(root, 'videos');
const perDay = Number(process.env.VIUP_PER_DAY ?? channel.videosPerDay ?? 3);

const slug = (s: string) =>
	s
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/đ/gi, 'd')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
		.slice(0, 40);

const localDate = (d: Date) => d.toLocaleDateString('sv');
const countOn = (day: string) => (existsSync(join(videosDir, day)) ? readdirSync(join(videosDir, day)).filter((f) => f.endsWith('.mp4')).length : 0);
const nextOpenDay = () => {
	const d = new Date();
	while (countOn(localDate(d)) >= perDay) d.setDate(d.getDate() + 1);
	return localDate(d);
};

const aboutLine = (s: {name: string; scientificName?: string; where?: string}) =>
	s.name && (s.scientificName || s.where) ? `📌 ${s.name}${s.scientificName ? ` (${s.scientificName})` : ''}${s.where ? ` — ${s.where}` : ''}` : '';

const produce = async (topic: string, format: string, day: string, sources?: Source[]) => {
	let result;
	try {
		result = await makeScript(db, {topic, format, sources, stylePack: values.style, singlePass: values['single-pass']});
	} catch (e) {
		console.error(`✗ ${(e as Error).message}`);
		return false;
	}
	const name = `${result.scriptId}-${slug(topic)}`;
	mkdirSync(join(videoDir, 'out', 'specs'), {recursive: true});
	const specPath = join(videoDir, 'out', 'specs', `${name}.json`);
	writeFileSync(specPath, `${JSON.stringify({...result.draft.spec, title: result.draft.title}, null, 2)}\n`);
	console.log(`• Kịch bản: ${relative(root, specPath)}`);
	if (!result.pass) {
		const why = result.draft.covered ? `Không qua QA sau ${result.attempts.length} lần viết` : 'Nguồn không đủ thông tin';
		console.error(`✗ ${why} — bỏ chủ đề này (chi tiết: bảng scripts #${result.scriptId} trong DB).`);
		return false;
	}
	if (values['visual-qa']) {
		console.log('• Visual QA & Auto-Fix...');
		const studioForQa = readStudioSettings();
		const vqa = await runVisualQa(db, {...result.draft.spec, title: result.draft.title}, {
			specFilePrefix: name,
			tts: studioForQa.tts,
			onLog: (l) => console.log(`  ${l}`),
		});
		result.draft.spec = vqa.spec;
		writeFileSync(specPath, `${JSON.stringify({...vqa.spec, title: result.draft.title}, null, 2)}\n`);
		await db.update(schema.scripts).set({spec: {...vqa.spec, title: result.draft.title}}).where(eq(schema.scripts.id, result.scriptId));
		console.log(`  ${vqa.summary}`);
	}
	if (values['no-render']) return true;

	const dayDir = join(videosDir, day);
	const base = `${countOn(day) + 1}-${slug(topic)}`;
	const out = join(dayDir, `${base}.mp4`);
	console.log('• Render...');
	mkdirSync(dayDir, {recursive: true});
	const studio = readStudioSettings();
	const r = spawnSync(
		'node',
		[
			'scripts/render.ts',
			specPath,
			...(values.stills ? ['--stills'] : ['--out', out]),
			'--engine',
			studio.tts.engine,
			'--voice',
			studio.tts.voice,
			'--device',
			studio.tts.device,
			'--hwaccel',
			studio.render.hwaccel,
			...(studio.tts.refAudio ? ['--ref-audio', studio.tts.refAudio] : []),
		],
		{cwd: videoDir, stdio: 'inherit'},
	);
	if (r.status !== 0) throw new Error(`Render lỗi (mã ${r.status})`);
	if (values.stills) {
		console.log('✓ Xem nhanh: packages/video/out/stills/sheet.png');
		return true;
	}

	const manifest = JSON.parse(readFileSync(join(videoDir, 'public', 'manifest.json'), 'utf8'));
	await db.insert(schema.videos).values({scriptId: result.scriptId, path: out, durationSec: manifest.duration});
	const {title} = result.draft;
	const hooks = await suggestHooks(db, {title, topic, format});
	writeFileSync(join(dayDir, `${base}.txt`), captionText({day, topic, format, title, script: result.draft.spec.lines.map((l) => l.text).join(' '), hooks, about: aboutLine(result.draft.subject)}));
	console.log(`✓ Xong: ${relative(root, out)} (${manifest.duration.toFixed(1)} giây) — đăng ngày ${day}`);
	console.log(`  Caption: ${relative(root, join(dayDir, `${base}.txt`))}`);
	return true;
};

if (values.auto) {
	let made = 0;
	let short = false;
	for (let n = 0; n < Number(values.days); n++) {
		const day = nextOpenDay();
		if (values.ahead && day > localDate(new Date(Date.now() + Number(values.ahead) * 86_400_000))) {
			console.log(`Đã đủ video tới ${day} (giới hạn --ahead ${values.ahead}), không làm thêm.`);
			break;
		}
		const missing = perDay - countOn(day);
		const plan = planFormats(channel.formats, missing);
		console.log(`\n=== Ngày ${day}: cần thêm ${missing} video (${Object.entries(plan).map(([f, k]) => `${f} ×${k}`).join(', ')}) ===`);
		for (const [format, k] of Object.entries(plan)) {
			if (!FORMATS[format]) continue;
			for (let slot = 0; slot < k; slot++) {
				let ok = false;
				for (let tries = 0; tries < 4 && !ok; tries++) {
					const idea = await nextIdea(db, format);
					if (!idea) break;
					console.log(`\n--- [${format}] ${idea.title} (điểm ${idea.score?.toFixed(1)}) ---`);
					try {
						const ideaSources: Source[] | undefined = idea.sourceText
							? [{title: idea.title, url: idea.sourceUrl ?? 'trend', text: idea.sourceText}]
							: undefined;
						ok = await produce(idea.title, format, day, ideaSources);
					} catch (e) {
						console.error(`✗ ${(e as Error).message} — "${idea.title}" để lần chạy sau`);
						await db.update(schema.ideas).set({status: 'new'}).where(eq(schema.ideas.id, idea.id));
						break;
					}
				}
				if (ok) made++;
				else {
					short = true;
					console.error(`✗ Không làm được video ${format} cho ngày ${day}`);
				}
			}
		}
		if (countOn(day) < perDay) break;
	}
	console.log(`\nĐã làm ${made} video. Thống kê agy CLI hôm nay:`);
	for (const u of await usage(db)) console.log(`  ${u.model}: ${u.day} lượt thành công, ${u.errors} lỗi`);
	process.exit(short ? 2 : 0);
}

const topic = positionals.join(' ').trim();
if (!topic) {
	console.log(`Cách dùng: npm run make -- "chủ đề hoặc URL" [--format ${Object.keys(FORMATS).join('|')}] [--angles] [--date YYYY-MM-DD] [--source nguon.txt] [--no-render] [--stills]`);
	console.log('           npm run make -- --trends   |   npm run make -- --ideas [--discover]   |   npm run make -- --auto [--days N]   |   npm run make -- --usage');
	process.exit(1);
}
if (values.angles) {
	console.log(`• Đang phân tích & tìm nguồn cho: ${topic}`);
	const res = await proposeAnglesFromInput(db, topic, values.format);
	console.log(`\nTóm tắt nguồn:\n${res.subjectSummary}\n`);
	res.angles.forEach((a, idx) => {
		console.log(`${idx + 1}. [${a.pillar}] ${a.title} (Curiosity ${a.curiosityGap}/5)`);
		console.log(`   Hook: ${a.hook}`);
		console.log(`   Angle: ${a.angle}`);
		console.log(`   Visual 2D: ${a.visualPlan}\n`);
	});
	process.exit(0);
}
let resolvedSources = values.source ? sourceFromText(readFileSync(values.source, 'utf8'), values.source) : undefined;
let resolvedTopic = topic;
if (!resolvedSources && /^https?:\/\//i.test(topic)) {
	console.log(`• Đang lấy nội dung từ URL: ${topic}`);
	const scraped = await scrapeUrl(topic);
	resolvedSources = [{title: scraped.title, url: scraped.url, text: scraped.text}];
	resolvedTopic = scraped.title || topic;
}
const ok = await produce(resolvedTopic, values.format, values.date ?? nextOpenDay(), resolvedSources);
process.exit(ok ? 0 : 2);
