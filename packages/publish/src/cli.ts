import {existsSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {findRepoRoot, loadEnv, readCaption, type YoutubePrivacy} from '@viup/core';
import {pushDrafts} from './drafts.ts';
import {refreshStats} from './stats.ts';
import {tiktokAuth, tiktokUpload} from './tiktok.ts';
import {youtubeAuth, youtubeUpload} from './youtube.ts';

loadEnv();

const [command, ...rest] = process.argv.slice(2);

const latestVideo = () => {
	const videos = join(findRepoRoot(), 'videos');
	if (!existsSync(videos)) return undefined;
	return readdirSync(videos, {recursive: true, encoding: 'utf8'})
		.filter((f) => f.endsWith('.mp4'))
		.map((f) => join(videos, f))
		.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
};

switch (command) {
	case 'tiktok:auth':
		await tiktokAuth();
		break;
	case 'youtube:auth':
		await youtubeAuth();
		break;
	case 'tiktok:upload': {
		const file = rest[0] ?? latestVideo();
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
	case 'youtube:upload': {
		const privacyIdx = rest.indexOf('--privacy');
		const privacyArg = privacyIdx >= 0 ? rest[privacyIdx + 1] : undefined;
		const privacy: YoutubePrivacy =
			privacyArg === 'public' || privacyArg === 'unlisted' ? privacyArg : 'private';
		const fileArg = rest.find((a, i) => !a.startsWith('--') && i !== privacyIdx + 1);
		const file = fileArg ?? latestVideo();
		if (!file || !existsSync(file)) {
			console.error(`Không thấy video ${file ?? ''} — tạo trước: npm run make -- "chủ đề"`);
			process.exit(1);
		}
		const c = readCaption(file);
		console.log(`Đang upload ${file} lên YouTube Shorts (${privacy})...`);
		const r = await youtubeUpload({
			file,
			title: c.youtubeTitle || c.title || 'Video ngắn thú vị',
			description: c.youtubeDescription || c.caption || '',
			privacy,
		});
		console.log(`Xong: ${r.url} (Studio: ${r.studioUrl}, trạng thái: ${r.privacy})`);
		break;
	}
	case 'drafts': {
		const platformIdx = rest.indexOf('--platform');
		const platformArg = platformIdx >= 0 ? rest[platformIdx + 1] : undefined;
		const platform = platformArg === 'tiktok' || platformArg === 'youtube' ? platformArg : 'all';
		const day = rest.find((a, i) => /^\d{4}-\d{2}-\d{2}$/.test(a) && i !== platformIdx + 1) ?? new Date().toLocaleDateString('sv');
		const r = await pushDrafts(day, console.log, {platform});
		console.log(`Xong ${day}: ${r.done.length} đã đẩy, ${r.failed.length} lỗi${r.done.length + r.failed.length ? '' : ' (không có gì mới)'}`);
		if (r.failed.length) process.exitCode = 2;
		break;
	}
	case 'stats': {
		const s = await refreshStats();
		const errs = Object.entries(s.errors)
			.map(([k, v]) => `${k}: ${v}`)
			.join('; ');
		console.log(`Thống kê: ${s.items.length} video${errs ? ` — lỗi (${errs})` : ''}`);
		break;
	}
	default:
		console.log(
			'Lệnh: drafts [YYYY-MM-DD] [--platform all|tiktok|youtube] | stats | tiktok:auth | tiktok:upload [file.mp4] | youtube:auth | youtube:upload [file.mp4] [--privacy private|unlisted|public]',
		);
		process.exitCode = 1;
}
