// Thư mục videos/<ngày đăng>/: đọc caption (.txt), trạng thái đẩy nháp TikTok (uploads.json), cài đặt đăng (data/publish.json)
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {findRepoRoot} from './db.ts';

export const videosRoot = () => join(findRepoRoot(), 'videos');

const readJson = <T>(path: string, fallback: T): T => {
	try {
		return JSON.parse(readFileSync(path, 'utf8'));
	} catch {
		return fallback;
	}
};
const writeJson = (path: string, data: unknown) => {
	mkdirSync(join(path, '..'), {recursive: true});
	writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
};

export type Caption = {day: string; topic: string; format: string; title: string; caption: string; script: string};

// Tách các mục trong file .txt do `npm run make` hoặc Studio tạo
export const parseCaption = (txt: string): Caption => {
	const section = (header: string) => {
		const i = txt.indexOf(`${header}\n`);
		return i < 0 ? '' : txt.slice(i + header.length + 1).split(/\n\n/)[0].trim();
	};
	const title = section('Tiêu đề:');
	const topic = txt.match(/^Chủ đề: (.*)$/m)?.[1] ?? title;
	const caption = section('TikTok (caption):');
	const script = section('Lời thoại:');
	return {
		day: txt.match(/^Ngày đăng: (.*)$/m)?.[1] ?? '',
		topic,
		format: txt.match(/^Định dạng: (.*)$/m)?.[1] ?? 'weird-mystery',
		title,
		caption,
		script,
	};
};

export const readCaption = (mp4: string) => {
	const txt = mp4.replace(/\.mp4$/, '.txt');
	return parseCaption(existsSync(txt) ? readFileSync(txt, 'utf8') : '');
};

// Đã đẩy nháp lên TikTok: {"1-abc.mp4": {"tiktok": {...}}}
export type UploadRecord = {at: string; id?: string; url?: string; error?: string};
export type Uploads = Record<string, Partial<Record<'tiktok', UploadRecord>>>;
const uploadsFile = (day: string) => join(videosRoot(), day, 'uploads.json');
export const readUploads = (day: string) => readJson<Uploads>(uploadsFile(day), {});
export const writeUploads = (day: string, data: Uploads) => writeJson(uploadsFile(day), data);

// Bật/tắt tự đẩy nháp TikTok (sửa trong app: Cài đặt)
export type PublishSettings = {tiktok: boolean};
const settingsFile = () => join(findRepoRoot(), 'data', 'publish.json');
export const readPublishSettings = (): PublishSettings => {
	const raw = readJson<Partial<PublishSettings>>(settingsFile(), {});
	return {tiktok: raw.tiktok ?? true};
};
export const writePublishSettings = (s: PublishSettings) => writeJson(settingsFile(), {tiktok: s.tiktok});

// Số liệu xem/thích lấy về từ TikTok (npm run stats), lưu bản mới nhất
export type StatItem = {
	platform: 'tiktok';
	id: string;
	title: string;
	url: string;
	publishedAt: string; // ISO
	views: number;
	likes: number;
	comments: number;
	shares?: number;
};
export type StatsSnapshot = {fetchedAt: string; items: StatItem[]; errors: Record<string, string>};
const statsFile = () => join(findRepoRoot(), 'data', 'stats.json');
export const readStats = () => readJson<StatsSnapshot | null>(statsFile(), null);
export const writeStats = (s: StatsSnapshot) => writeJson(statsFile(), s);

// Cài đặt Studio (agy CLI model, TTS GPU/Voice Clone, Render NVENC)
export type StudioSettings = {
	agy: {high: string; medium: string; low: string};
	tts: {engine: 'vieneu' | 'f5' | 'edge'; voice: string; refAudio: string; device: 'auto' | 'cuda' | 'cpu'};
	render: {hwaccel: 'auto' | 'nvenc' | 'cpu'};
};

export const DEFAULT_STUDIO_SETTINGS: StudioSettings = {
	agy: {
		high: 'gemini-4-hydrogen-medium',
		medium: 'gemini-4-hydrogen-medium',
		low: 'gemini-4-hydrogen-low',
	},
	tts: {
		engine: 'vieneu',
		voice: 'Thiện Minh',
		refAudio: '',
		device: 'auto',
	},
	render: {
		hwaccel: 'auto',
	},
};

const studioFile = () => join(findRepoRoot(), 'data', 'studio.json');
export const voicesRoot = () => join(findRepoRoot(), 'assets', 'voices');

export const readStudioSettings = (): StudioSettings => {
	const raw = readJson<Partial<StudioSettings>>(studioFile(), {});
	return {
		agy: {...DEFAULT_STUDIO_SETTINGS.agy, ...raw.agy},
		tts: {...DEFAULT_STUDIO_SETTINGS.tts, ...raw.tts},
		render: {...DEFAULT_STUDIO_SETTINGS.render, ...raw.render},
	};
};

export const writeStudioSettings = (s: StudioSettings) => writeJson(studioFile(), s);
