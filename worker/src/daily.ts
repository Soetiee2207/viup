// Runner chạy on-demand (gọi từ Web Studio hoặc `npm run daily`):
// làm video theo nhu cầu, đẩy nháp TikTok, lấy số liệu TikTok, ghi log và dọn video cũ.
import {spawn} from 'node:child_process';
import {appendFileSync, closeSync, existsSync, mkdirSync, openSync, readdirSync, rmSync, statSync, unlinkSync} from 'node:fs';
import {join} from 'node:path';
import {findRepoRoot, loadEnv} from '@viup/core';

loadEnv();
const root = findRepoRoot();
const KEEP_DAYS = Number(process.env.VIUP_KEEP_DAYS ?? 14);
const today = new Date().toLocaleDateString('sv');
const logDir = join(root, 'data', 'logs');
mkdirSync(logDir, {recursive: true});
const logFile = join(logDir, `${today}.log`);
const log = (s: string) => {
	const line = `[${new Date().toLocaleTimeString('vi-VN')}] ${s}`;
	console.log(line);
	appendFileSync(logFile, `${line}\n`);
};

const notify = async (title: string, body: string) => {
	const {TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chat} = process.env;
	if (!token || !chat) return;
	await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
		method: 'POST',
		headers: {'Content-Type': 'application/json'},
		body: JSON.stringify({chat_id: chat, text: `${title}\n${body}`}),
	}).catch((e) => log(`Telegram lỗi: ${e}`));
};

// Khoá để 2 lần chạy không đè nhau
const lock = join(root, 'data', 'daily.lock');
if (existsSync(lock) && Date.now() - statSync(lock).mtimeMs < 3 * 3600_000) {
	log('Đang có lần chạy khác, bỏ qua.');
	process.exit(0);
}
closeSync(openSync(lock, 'w'));

const step = (args: string[]) =>
	new Promise<number>((resolve) => {
		const p = spawn(process.execPath, args, {cwd: root});
		const onData = (b: Buffer) => {
			for (const line of b.toString().split('\n'))
				if (line.trim() && !/^(Encoded|Rendered|Bundl|Getting|Composition|Codec|Concurrency|\[\d+\/\d+\])/.test(line)) log(line);
		};
		p.stdout.on('data', onData);
		p.stderr.on('data', onData);
		p.on('close', (c) => resolve(c ?? 1));
	});

const countVideos = (day: string) => {
	const dir = join(root, 'videos', day);
	return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.mp4')).length : 0;
};

try {
	log('=== Bắt đầu: tạo video TikTok hôm nay ===');
	const code = await step(['packages/brain/src/make.ts', '--auto', '--days', '1']);

	log('=== Đẩy nháp TikTok hôm nay ===');
	const drafts = await step(['packages/publish/src/cli.ts', 'drafts', today]);
	await step(['packages/publish/src/cli.ts', 'stats']);

	const cutoff = new Date(Date.now() - KEEP_DAYS * 86_400_000).toLocaleDateString('sv');
	const videosDir = join(root, 'videos');
	for (const d of existsSync(videosDir) ? readdirSync(videosDir) : []) {
		if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d < cutoff) {
			rmSync(join(videosDir, d), {recursive: true, force: true});
			log(`Đã xoá video cũ: videos/${d}`);
		}
	}
	for (const f of readdirSync(logDir)) if (f.slice(0, 10) < cutoff) rmSync(join(logDir, f), {force: true});

	const summary = `Hôm nay ${countVideos(today)} video (thư mục videos/).`;
	log(summary);
	const draftNote = drafts === 0 ? 'Đã đẩy nháp TikTok cho video hôm nay.' : 'Đẩy nháp TikTok có lỗi, xem log.';
	log(draftNote);
	if (code === 0) await notify('viup: đã tạo video TikTok', `${summary}\n${draftNote}`);
	else {
		log(`⚠ Chưa làm đủ video (mã ${code}), xem log để kiểm tra agy CLI / TTS / render.`);
		await notify('viup: chưa làm đủ video', `${summary}\nXem log: data/logs/${today}.log`);
	}
	log('=== Xong ===');
} catch (e) {
	log(`LỖI: ${(e as Error).stack ?? e}`);
	await notify('viup: lỗi khi chạy tạo video', `${(e as Error).message}\nXem data/logs/${today}.log`);
	process.exitCode = 1;
} finally {
	unlinkSync(lock);
}
