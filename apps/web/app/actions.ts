'use server';
// Server Actions cho Web Studio (chạy nội bộ 127.0.0.1).
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {rmSync} from 'node:fs';
import {join} from 'node:path';
import {eq} from 'drizzle-orm';
import {revalidatePath} from 'next/cache';
import {ensureDefaultChannel, schema} from '@viup/core';
import {AUTH_PLATFORMS, type AuthPlatform} from '@/lib/auth';
import {getDb} from '@/lib/db';
import {appendTaskLog, attachTaskCancel, createTask, failTask, finishTask, updateTask, type TaskType} from '@/lib/tasks';
import {PLATFORMS, readPosted, root, safeVideoPath, writePosted, type Platform} from '@/lib/viup';

const runTrackedScript = (
	type: TaskType,
	title: string,
	script: string,
	args: string[],
	onDoneRevalidate?: string,
): Promise<void> =>
	new Promise((resolve) => {
		const task = createTask({type, title, stage: 'Đang chạy...', progress: 25});
		const child = spawn(/*turbopackIgnore: true*/ process.execPath, [join(root, script), ...args], {
			cwd: root,
			windowsHide: true,
		});
		attachTaskCancel(task.id, () => {
			child.kill();
		});
		const onChunk = (buf: Buffer) => {
			for (const l of buf.toString('utf8').split(/\r?\n/)) {
				if (l.trim()) {
					appendTaskLog(task.id, l.trim());
					updateTask(task.id, {stage: l.trim().slice(0, 80), progress: 65});
				}
			}
		};
		child.stdout.on('data', onChunk);
		child.stderr.on('data', onChunk);
		child.on('error', (err) => {
			failTask(task.id, err);
			resolve();
		});
		child.on('close', (code) => {
			if (code === 0) {
				finishTask(task.id, {stage: 'Hoàn tất!', href: onDoneRevalidate});
				if (onDoneRevalidate) revalidatePath(onDoneRevalidate);
			} else {
				failTask(task.id, task.logs.at(-1) || `Tiến trình kết thúc với mã ${code}`);
			}
			resolve();
		});
		setTimeout(resolve, 400);
	});

export async function togglePosted(day: string, file: string, platform: Platform) {
	if (!PLATFORMS.includes(platform)) return;
	safeVideoPath(day, file);
	const posted = readPosted(day);
	const cur = posted[file] ?? {};
	posted[file] = {...cur, [platform]: !cur[platform]};
	writePosted(day, posted);
	revalidatePath('/videos');
	revalidatePath('/');
}

export async function deleteVideo(day: string, file: string) {
	const mp4 = safeVideoPath(day, file);
	if (!mp4.endsWith('.mp4')) return;
	rmSync(mp4, {force: true});
	rmSync(mp4.replace(/\.mp4$/, '.txt'), {force: true});
	revalidatePath('/videos');
	revalidatePath('/');
}

const fingerprint = (topic: string) =>
	createHash('sha1')
		.update(topic.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim())
		.digest('hex');

export async function addIdea(formData: FormData) {
	const title = String(formData.get('title') ?? '').trim();
	const format = String(formData.get('format') ?? 'weird-mystery');
	if (!title) return;
	const db = await getDb();
	await ensureDefaultChannel(db);
	const [channel] = await db.select().from(schema.channels).limit(1);
	await db
		.insert(schema.ideas)
		.values({channelId: channel.id, format, title, summary: 'Thêm tay từ Studio', fingerprint: fingerprint(title), score: 99})
		.onConflictDoUpdate({target: [schema.ideas.channelId, schema.ideas.fingerprint], set: {status: 'new', score: 99}});
	revalidatePath('/ideas');
}

export async function rejectIdea(id: number) {
	const db = await getDb();
	await db.update(schema.ideas).set({status: 'rejected'}).where(eq(schema.ideas.id, id));
	revalidatePath('/ideas');
}

export async function pushDraftsNow(day: string, platform: 'all' | 'tiktok' | 'youtube' = 'all') {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
	const label =
		platform === 'youtube' ? 'Upload YouTube Shorts' : platform === 'tiktok' ? 'Đẩy Nháp TikTok' : 'Đẩy TikTok & YouTube';
	await runTrackedScript(
		'drafts',
		`${label} (${day})`,
		'packages/publish/src/cli.ts',
		['drafts', day, '--platform', platform],
		'/videos',
	);
}

export async function refreshStatsNow() {
	await runTrackedScript('stats', 'Đồng bộ Thống Kê TikTok', 'packages/publish/src/cli.ts', ['stats'], '/stats');
}

export async function relogin(platform: AuthPlatform) {
	if (!AUTH_PLATFORMS.includes(platform)) return;
	await runTrackedScript('auth', `Đăng nhập ${platform}`, 'packages/publish/src/cli.ts', [`${platform}:auth`], '/settings');
}
