// Viết lại caption + hashtag TikTok cho video đã làm, không render lại.
import {existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createDb, loadEnv, migrateDb, parseCaption, videosRoot} from '@viup/core';
import {captionText, suggestHooks} from './captions.ts';

loadEnv();
const db = createDb();
await migrateDb(db);

const today = new Date().toLocaleDateString('sv');
const arg = process.argv[2];
const days = existsSync(videosRoot())
	? readdirSync(videosRoot()).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && (arg ? d === arg : d >= today))
	: [];

for (const day of days.sort()) {
	const dir = join(videosRoot(), day);
	for (const f of readdirSync(dir).filter((f) => f.endsWith('.txt')).sort()) {
		const path = join(dir, f);
		const txt = readFileSync(path, 'utf8');
		const c = parseCaption(txt);
		const hooks = await suggestHooks(db, {title: c.title, topic: c.topic, format: c.format});
		writeFileSync(path, captionText({day, topic: c.topic, format: c.format, title: c.title, script: c.script, hooks}));
		console.log(`✓ ${day}/${f}: ${[...hooks.hashtags].join(' ')} | ${hooks.question}`);
	}
}
