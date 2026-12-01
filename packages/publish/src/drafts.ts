// Đẩy video của một ngày đăng lên làm nháp TikTok (hộp thư nháp). Bạn vào app TikTok chỉnh & bấm đăng.
// Nhớ đã đẩy cái nào trong videos/<ngày>/uploads.json -> chạy lại không đẩy trùng; lỗi thì lần chạy sau thử lại.
import {existsSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {readPublishSettings, readUploads, videosRoot, writeUploads} from '@viup/core';
import {tiktokUpload} from './tiktok.ts';

export type DraftResult = {done: string[]; failed: string[]};

export const pushDrafts = async (day: string, log: (s: string) => void = console.log): Promise<DraftResult> => {
	const dir = join(videosRoot(), day);
	const result: DraftResult = {done: [], failed: []};
	if (!existsSync(dir)) return result;
	const settings = readPublishSettings();
	if (!settings.tiktok) return result;
	const files = readdirSync(dir)
		.filter((f) => f.endsWith('.mp4'))
		.sort((a, b) => parseInt(a) - parseInt(b));

	for (const file of files) {
		const uploads = readUploads(day);
		if (uploads[file]?.tiktok?.id) continue;
		log(`• Đẩy nháp tiktok: ${day}/${file}`);
		try {
			const r = await tiktokUpload(join(dir, file));
			uploads[file] = {...uploads[file], tiktok: {at: new Date().toISOString(), id: r.publishId}};
			result.done.push(`tiktok:${file}`);
			log('  ✓ tiktok xong');
		} catch (e) {
			const msg = (e as Error).message.slice(0, 300);
			uploads[file] = {...uploads[file], tiktok: {at: new Date().toISOString(), error: msg}};
			result.failed.push(`tiktok:${file}`);
			log(`  ✗ tiktok lỗi: ${msg}`);
		}
		writeUploads(day, uploads);
	}
	return result;
};
