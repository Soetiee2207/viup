// Đọc trạng thái tool từ ổ đĩa + DB cho giao diện (chỉ chạy phía server)
import {existsSync, readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {join, resolve, sep} from 'node:path';
import {and, gte, inArray, sql} from 'drizzle-orm';
import {findRepoRoot, parseCaption, readUploads, schema, type Db, type Uploads} from '@viup/core';

export const root = findRepoRoot();
export const videosDir = join(root, 'videos');
export const logDir = join(root, 'data', 'logs');
export const lockFile = join(root, 'data', 'daily.lock');

export const PLATFORMS = ['tiktok', 'youtube'] as const;
export type Platform = (typeof PLATFORMS)[number];
export const PLATFORM_LABEL: Record<Platform, string> = {tiktok: 'TikTok', youtube: 'YouTube Shorts'};

export const PILLARS = [
	{id: 'weird-mystery', label: 'Bí ẩn đời thực'},
	{id: 'dark-psych', label: 'Tâm lý học Gen Z'},
	{id: 'bizarre-fact', label: 'Sự thật nghe như bịa'},
	{id: 'internet-lore', label: 'Chuyện lạ Internet'},
] as const;

export const PILLAR_LABEL: Record<string, string> = Object.fromEntries(PILLARS.map((p) => [p.id, p.label]));

export const localDate = (d = new Date()) => d.toLocaleDateString('sv');
export const addDays = (day: string, n: number) => {
	const d = new Date(`${day}T12:00:00`);
	d.setDate(d.getDate() + n);
	return localDate(d);
};

const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
export const listDays = () => (existsSync(videosDir) ? readdirSync(videosDir).filter(isDay).sort() : []);

// Chặn đường dẫn thoát ra ngoài videos/
export const safeVideoPath = (...parts: string[]) => {
	const p = resolve(videosDir, ...parts);
	if (!p.startsWith(videosDir + sep)) throw new Error('Đường dẫn không hợp lệ');
	return p;
};

type Posted = Record<string, Partial<Record<Platform, boolean>>>;
const postedFile = (day: string) => safeVideoPath(day, 'posted.json');
export const readPosted = (day: string): Posted => {
	try {
		return JSON.parse(readFileSync(postedFile(day), 'utf8'));
	} catch {
		return {};
	}
};
export const writePosted = (day: string, data: Posted) => writeFileSync(postedFile(day), `${JSON.stringify(data, null, 2)}\n`);

export type VideoItem = {
	file: string;
	name: string;
	topic: string;
	title: string;
	format: string;
	caption: string;
	script: string;
	youtubeTitle: string;
	youtubeDescription: string;
	posted: Partial<Record<Platform, boolean>>;
	uploads: Uploads[string];
	sizeMb: number;
};

export const listVideos = (day: string): VideoItem[] => {
	const dir = safeVideoPath(day);
	if (!existsSync(dir)) return [];
	const posted = readPosted(day);
	const uploads = readUploads(day);
	return readdirSync(dir)
		.filter((f) => f.endsWith('.mp4'))
		.sort((a, b) => parseInt(a) - parseInt(b))
		.map((file) => {
			const txtPath = join(dir, file.replace(/\.mp4$/, '.txt'));
			const c = parseCaption(existsSync(txtPath) ? readFileSync(txtPath, 'utf8') : '');
			return {
				file,
				name: file.replace(/\.mp4$/, ''),
				topic: c.topic,
				title: c.title,
				format: c.format,
				caption: c.caption,
				script: c.script,
				youtubeTitle: c.youtubeTitle,
				youtubeDescription: c.youtubeDescription,
				posted: posted[file] ?? {},
				uploads: uploads[file] ?? {},
				sizeMb: statSync(join(dir, file)).size / 1e6,
			};
		});
};

export const isRunning = () => existsSync(lockFile) && Date.now() - statSync(lockFile).mtimeMs < 3 * 3600_000;

export const readLog = (day: string, lines = 200) => {
	const f = join(logDir, `${day}.log`);
	if (!isDay(day) || !existsSync(f)) return '';
	return readFileSync(f, 'utf8').split('\n').slice(-lines).join('\n');
};
export const listLogs = () => (existsSync(logDir) ? readdirSync(logDir).map((f) => f.replace(/\.log$/, '')).filter(isDay).sort().reverse() : []);

const localDayStart = () => {
	const d = new Date();
	d.setHours(0, 0, 0, 0);
	return d;
};

export const agyUsage = async (db: Db) =>
	db
		.select({model: schema.apiCalls.model, n: sql<number>`count(*)`})
		.from(schema.apiCalls)
		.where(and(gte(schema.apiCalls.createdAt, localDayStart()), inArray(schema.apiCalls.status, ['ok', 'pending'])))
		.groupBy(schema.apiCalls.model);
