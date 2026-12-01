import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {NextResponse} from 'next/server';
import {secretsPath} from '@viup/core';
import {authStatus} from '@/lib/auth';
import {appendTaskLog, attachTaskCancel, cancelTask, createTask, failTask, finishTask, listTasks} from '@/lib/tasks';
import {root} from '@/lib/viup';

export const runtime = 'nodejs';

const CLIENT_FILE = () => secretsPath('youtube_client.json');
const DEFAULT_AUTH_URI = 'https://accounts.google.com/o/oauth2/v2/auth';
const DEFAULT_TOKEN_URI = 'https://oauth2.googleapis.com/token';

const readClientInfo = () => {
	const file = CLIENT_FILE();
	if (!existsSync(file)) return {hasClientConfig: false, clientIdMasked: ''};
	try {
		const raw = JSON.parse(readFileSync(file, 'utf8')) as {
			installed?: {client_id?: string; client_secret?: string};
			web?: {client_id?: string; client_secret?: string};
			client_id?: string;
			client_secret?: string;
		};
		const c = raw.installed ?? raw.web ?? raw;
		const id = c.client_id?.trim() ?? '';
		const secret = c.client_secret?.trim() ?? '';
		const valid = Boolean(id && secret);
		const masked = id.length > 10 ? `${id.slice(0, 6)}••••${id.slice(-8)}` : id;
		return {hasClientConfig: valid, clientIdMasked: valid ? masked : ''};
	} catch {
		return {hasClientConfig: false, clientIdMasked: ''};
	}
};

export async function GET() {
	const status = await authStatus('youtube');
	const info = readClientInfo();
	return NextResponse.json({ok: true, status, ...info});
}

export async function POST(req: Request) {
	try {
		const body = (await req.json()) as {
			action?: 'save-client' | 'start-auth';
			rawJson?: string;
			clientId?: string;
			clientSecret?: string;
		};

		if (body.action === 'save-client') {
			const file = CLIENT_FILE();
			mkdirSync(dirname(file), {recursive: true});

			if (body.rawJson?.trim()) {
				let parsed: {
					installed?: {client_id?: string; client_secret?: string};
					web?: {client_id?: string; client_secret?: string};
					client_id?: string;
					client_secret?: string;
				};
				try {
					parsed = JSON.parse(body.rawJson.trim()) as typeof parsed;
				} catch {
					return NextResponse.json({ok: false, error: 'File JSON không hợp lệ'}, {status: 400});
				}
				const picked = parsed.installed ?? parsed.web ?? parsed;
				if (!picked?.client_id?.trim() || !picked?.client_secret?.trim()) {
					return NextResponse.json(
						{ok: false, error: 'JSON thiếu client_id hoặc client_secret'},
						{status: 400},
					);
				}
				writeFileSync(file, `${JSON.stringify(parsed, null, 2)}\n`, {mode: 0o600});
				return NextResponse.json({ok: true, ...readClientInfo()});
			}

			const clientId = body.clientId?.trim() ?? '';
			const clientSecret = body.clientSecret?.trim() ?? '';
			if (!clientId || !clientSecret) {
				return NextResponse.json({ok: false, error: 'Vui lòng nhập đủ Client ID và Client Secret'}, {status: 400});
			}
			const wrapped = {
				installed: {
					client_id: clientId,
					client_secret: clientSecret,
					auth_uri: DEFAULT_AUTH_URI,
					token_uri: DEFAULT_TOKEN_URI,
				},
			};
			writeFileSync(file, `${JSON.stringify(wrapped, null, 2)}\n`, {mode: 0o600});
			return NextResponse.json({ok: true, ...readClientInfo()});
		}

		// Mặc định: start-auth
		const info = readClientInfo();
		if (!info.hasClientConfig) {
			return NextResponse.json(
				{
					ok: false,
					missingConfig: true,
					error:
						'Chưa có cấu hình Google OAuth (secrets/youtube_client.json). Hãy tải file JSON hoặc nhập Client ID/Secret ở Cài Đặt Studio → Kết nối YouTube.',
				},
				{status: 400},
			);
		}

		const task = createTask({
			type: 'auth',
			title: 'Đăng nhập YouTube OAuth (Google)',
			stage: 'Đang mở máy chủ callback & lấy link Google OAuth...',
			progress: 25,
		});
		const oldAuthTasks = listTasks().filter(
			(t) => t.id !== task.id && t.type === 'auth' && t.title.includes('YouTube') && t.status === 'running',
		);
		for (const old of oldAuthTasks) cancelTask(old.id);
		if (oldAuthTasks.length > 0) await new Promise((r) => setTimeout(r, 200));

		const result = await new Promise<{authUrl?: string; error?: string}>((resolve) => {
			const child = spawn(
				/*turbopackIgnore: true*/ process.execPath,
				[join(root, 'packages', 'publish', 'src', 'cli.ts'), 'youtube:auth'],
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
				resolve({error: errorHint || 'Quá thời gian chờ tạo link đăng nhập YouTube'});
			}, 6000);

			const onChunk = (buf: Buffer) => {
				for (const line of buf.toString('utf8').split(/\r?\n/)) {
					const t = line.trim();
					if (!t) continue;
					appendTaskLog(task.id, t);
					if (!errorHint && /Lỗi|Error|Thiếu|Google OAuth/i.test(t)) errorHint = t;
					if (!resolved && t.startsWith('https://accounts.google.com/')) {
						resolved = true;
						clearTimeout(timer);
						resolve({authUrl: t});
					}
				}
			};

			child.stdout.on('data', onChunk);
			child.stderr.on('data', onChunk);
			child.on('error', (err) => {
				failTask(task.id, err, 'Lỗi khởi chạy tiến trình YouTube auth');
				if (!resolved) {
					resolved = true;
					clearTimeout(timer);
					resolve({error: err.message});
				}
			});
			child.on('close', (code) => {
				if (code === 0) {
					finishTask(task.id, {stage: 'Đã kết nối YouTube thành công!', href: '/settings#youtube-auth'});
				} else {
					const msg = errorHint || task.logs.at(-1) || `Đăng nhập YouTube thất bại (mã ${code})`;
					failTask(task.id, msg, 'Đăng nhập YouTube thất bại');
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
