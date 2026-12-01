// Đẩy video của một ngày đăng lên TikTok (hộp thư nháp) và/hoặc YouTube Shorts (private/unlisted/public).
// Nhớ đã đẩy cái nào trong videos/<ngày>/uploads.json -> chạy lại không đẩy trùng; lỗi thì lần chạy sau thử lại.
import {existsSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {readCaption, readPublishSettings, readUploads, videosRoot, writeUploads} from '@viup/core';
import {tiktokUpload} from './tiktok.ts';
import {youtubeUpload} from './youtube.ts';

export type DraftResult = {done: string[]; failed: string[]};

export const pushDrafts = async (
	day: string,
	log: (s: string) => void = console.log,
	opts?: {platform?: 'all' | 'tiktok' | 'youtube'},
): Promise<DraftResult> => {
	const dir = join(videosRoot(), day);
	const result: DraftResult = {done: [], failed: []};
	if (!existsSync(dir)) return result;
	const settings = readPublishSettings();
	const wantTiktok = opts?.platform ? opts.platform === 'all' || opts.platform === 'tiktok' : settings.tiktok;
	const wantYoutube = opts?.platform ? opts.platform === 'all' || opts.platform === 'youtube' : settings.youtube;
	if (!wantTiktok && !wantYoutube) return result;

	const files = readdirSync(dir)
		.filter((f) => f.endsWith('.mp4'))
		.sort((a, b) => parseInt(a) - parseInt(b));

	for (const file of files) {
		const mp4 = join(dir, file);
		if (wantTiktok) {
			const uploads = readUploads(day);
			if (!uploads[file]?.tiktok?.id) {
				log(`• Đẩy nháp tiktok: ${day}/${file}`);
				try {
					const r = await tiktokUpload(mp4);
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
		}

		if (wantYoutube) {
			const uploads = readUploads(day);
			if (!uploads[file]?.youtube?.id) {
				log(`• Upload YouTube Shorts (${settings.youtubePrivacy}): ${day}/${file}`);
				try {
					const c = readCaption(mp4);
					const r = await youtubeUpload({
						file: mp4,
						title: c.youtubeTitle || c.title || file.replace(/\.mp4$/, ''),
						description: c.youtubeDescription || c.caption || '',
						privacy: settings.youtubePrivacy,
					});
					uploads[file] = {...uploads[file], youtube: {at: new Date().toISOString(), id: r.id, url: r.url}};
					result.done.push(`youtube:${file}`);
					log(`  ✓ youtube xong: ${r.url}`);
				} catch (e) {
					const msg = (e as Error).message.slice(0, 300);
					uploads[file] = {...uploads[file], youtube: {at: new Date().toISOString(), error: msg}};
					result.failed.push(`youtube:${file}`);
					log(`  ✗ youtube lỗi: ${msg}`);
				}
				writeUploads(day, uploads);
			}
		}
	}
	return result;
};
