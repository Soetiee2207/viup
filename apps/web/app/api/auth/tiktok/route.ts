import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {dirname, join} from 'node:path';
import {NextResponse} from 'next/server';
import {secretsPath} from '@viup/core';
import {authStatus} from '@/lib/auth';
import {appendTaskLog, attachTaskCancel, cancelTask, createTask, failTask, finishTask, listTasks} from '@/lib/tasks';
import {root} from '@/lib/viup';

export const runtime = 'nodejs';

const CLIENT_FILE = () => secretsPath('tiktok_client.json');
const REDIRECT_URI = 'http://localhost:8723/callback/';

const readClientInfo = () => {
	const file = CLIENT_FILE();
	if (!existsSync(file)) return {hasClientConfig: false, clientKeyMasked: ''};
	try {
		const c = JSON.parse(readFileSync(file, 'utf8')) as {client_key?: string; client_secret?: string};
		const key = c.client_key?.trim() ?? '';
		const secret = c.client_secret?.trim() ?? '';
		const valid = Boolean(key && secret && !key.startsWith('DAN_') && !secret.startsWith('DAN_'));
		const masked = key.length > 6 ? `${key.slice(0, 4)}••••${key.slice(-3)}` : key;
		return {hasClientConfig: valid, clientKeyMasked: valid ? masked : ''};
	} catch {
		return {hasClientConfig: false, clientKeyMasked: ''};
	}
};

export async function GET() {
	const status = await authStatus('tiktok');
	const info = readClientInfo();
	return NextResponse.json({ok: true, status, ...info, redirectUri: REDIRECT_URI});
}

export async function POST(req: Request) {
	try {
		const body = (await req.json()) as {
			action?: 'save-client' | 'start-auth';
			clientKey?: string;
			clientSecret?: string;
		};

		if (body.action === 'save-client') {
			const clientKey = body.clientKey?.trim() ?? '';
			const clientSecret = body.clientSecret?.trim() ?? '';
			if (!clientKey || !clientSecret) {
				return NextResponse.json({ok: false, error: 'Vui lòng nhập đủ Client Key và Client Secret'}, {status: 400});
			}
			const file = CLIENT_FILE();
			mkdirSync(dirname(file), {recursive: true});
			writeFileSync(file, `${JSON.stringify({client_key: clientKey, client_secret: clientSecret}, null, 2)}\n`, {
				mode: 0o600,
			});
			return NextResponse.json({ok: true, ...readClientInfo()});
		}

		// Mặc định: start-auth
		const info = readClientInfo();
		if (!info.hasClientConfig) {
			return NextResponse.json(
				{
					ok: false,
					missingConfig: true,
					error: 'Chưa có TikTok Client Key & Client Secret. Hãy điền ở Cài Đặt Studio → Kết nối TikTok trước.',
				},
				{status: 400},
			);
		}

		const task = createTask({
			type: 'auth',
			title: 'Đăng nhập TikTok OAuth (cổng 8723)',
			stage: 'Đang mở máy chủ callback & lấy link xác thực...',
			progress: 25,
		});
		// Đóng phiên OAuth đang treo trước đó (nếu người dùng bấm lại) để tránh xung đột cổng 8723 / lệch state
		const oldAuthTasks = listTasks().filter((t) => t.id !== task.id && t.type === 'auth' && t.status === 'running');
		for (const old of oldAuthTasks) cancelTask(old.id);
		if (oldAuthTasks.length > 0) await new Promise((r) => setTimeout(r, 200));

		const result = await new Promise<{authUrl?: string; error?: string}>((resolve) => {
			const child = spawn(
				/*turbopackIgnore: true*/ process.execPath,
				[join(root, 'packages', 'publish', 'src', 'cli.ts'), 'tiktok:auth'],
				{
					cwd: root,
					windowsHide: true,
					env: {...process.env, VIUP_OAUTH_NO_BROWSER: '1'},
				},
			);
			attachTaskCancel(task.id, () => {
				child.kill();
			});

			let resolved = false;
			let errorHint = '';
			const timer = setTimeout(() => {
				if (resolved) return;
				resolved = true;
				resolve({error: errorHint || 'Quá thời gian chờ tạo link đăng nhập TikTok'});
			}, 6000);

			const onChunk = (buf: Buffer) => {
				for (const line of buf.toString('utf8').split(/\r?\n/)) {
					const t = line.trim();
					if (!t) continue;
					appendTaskLog(task.id, t);
					if (!errorHint && /Lỗi|Error|Không mở được|Chưa điền/i.test(t)) errorHint = t;
					if (!resolved && t.startsWith('https://www.tiktok.com/v2/auth/authorize/')) {
						resolved = true;
						clearTimeout(timer);
						resolve({authUrl: t});
					}
				}
			};

			child.stdout.on('data', onChunk);
			child.stderr.on('data', onChunk);
			child.on('error', (err) => {
				failTask(task.id, err, 'Lỗi khởi chạy tiến trình TikTok auth');
				if (!resolved) {
					resolved = true;
					clearTimeout(timer);
					resolve({error: err.message});
				}
			});
			child.on('close', (code) => {
				if (code === 0) {
					finishTask(task.id, {stage: 'Đã kết nối TikTok thành công!', href: '/settings#tiktok-auth'});
				} else {
					const msg = errorHint || task.logs.at(-1) || `Đăng nhập TikTok thất bại (mã ${code})`;
					failTask(task.id, msg, 'Đăng nhập TikTok thất bại');
					if (!resolved) {
						resolved = true;
						clearTimeout(timer);
						resolve({error: msg});
					}
				}
			});
		});

		if (!result.authUrl) {
			return NextResponse.json({ok: false, error: result.error, taskId: task.id}, {status: 400});
		}
		return NextResponse.json({ok: true, authUrl: result.authUrl, taskId: task.id});
	} catch (e) {
		return NextResponse.json({ok: false, error: (e as Error).message}, {status: 500});
	}
}
