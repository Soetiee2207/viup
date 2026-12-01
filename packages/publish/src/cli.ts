import {existsSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {findRepoRoot, loadEnv} from '@viup/core';
import {pushDrafts} from './drafts.ts';
import {refreshStats} from './stats.ts';
import {tiktokAuth, tiktokUpload} from './tiktok.ts';

loadEnv();

const [command, ...rest] = process.argv.slice(2);

switch (command) {
	case 'tiktok:auth':
		await tiktokAuth();
		break;
	case 'tiktok:upload': {
		const videos = join(findRepoRoot(), 'videos');
		const latest = existsSync(videos)
			? readdirSync(videos, {recursive: true, encoding: 'utf8'})
					.filter((f) => f.endsWith('.mp4'))
					.map((f) => join(videos, f))
					.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0]
			: undefined;
		const file = rest[0] ?? latest;
		if (!file || !existsSync(file)) {
			console.error(`Không thấy video ${file ?? ''} — tạo trước: npm run make -- "chủ đề"`);
			process.exit(1);
		}
		console.log(`Đang đẩy ${file} vào nháp TikTok...`);
		const r = await tiktokUpload(file);
		console.log(`Mã theo dõi: ${r.publishId}`);
		console.log(
			r.status === 'PROCESSING_UPLOAD'
				? 'TikTok vẫn đang xử lý, vài phút nữa xem trong app.'
				: 'Xong: mở app TikTok → hộp thư (Inbox) / thông báo → chỉnh và đăng.',
		);
		const txt = file.replace(/\.mp4$/, '.txt');
		if (existsSync(txt)) console.log(`Caption: xem ${txt}`);
		break;
	}
	case 'drafts': {
		const day = rest[0] ?? new Date().toLocaleDateString('sv');
		const r = await pushDrafts(day);
		console.log(`Xong ${day}: ${r.done.length} đã đẩy, ${r.failed.length} lỗi${r.done.length + r.failed.length ? '' : ' (không có gì mới)'}`);
		if (r.failed.length) process.exitCode = 2;
		break;
	}
	case 'stats': {
		const s = await refreshStats();
		console.log(`tiktok: ${s.items.length} video${s.errors.tiktok ? ` — lỗi: ${s.errors.tiktok}` : ''}`);
		break;
	}
	default:
		console.log('Lệnh: drafts [YYYY-MM-DD] | stats | tiktok:auth | tiktok:upload [file.mp4]');
		process.exitCode = 1;
}
