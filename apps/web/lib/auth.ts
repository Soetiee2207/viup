// Trạng thái đăng nhập TikTok & YouTube cho giao diện; nhớ kết quả theo giờ sửa file token để không gọi API mỗi lần tải trang
import {existsSync, statSync} from 'node:fs';
import {secretsPath} from '@viup/core';
import {tiktokStatus, youtubeStatus, type AuthStatus} from '@viup/publish';

export const AUTH_PLATFORMS = ['tiktok', 'youtube'] as const;
export type AuthPlatform = (typeof AUTH_PLATFORMS)[number];

const tokenFile = (p: AuthPlatform) => secretsPath(`${p}_token.json`);
const cache = new Map<AuthPlatform, {mtime: number; at: number; status: AuthStatus}>();

export const authStatus = async (p: AuthPlatform): Promise<AuthStatus> => {
	const file = tokenFile(p);
	const mtime = existsSync(file) ? statSync(file).mtimeMs : 0;
	const hit = cache.get(p);
	if (hit && hit.mtime === mtime && Date.now() - hit.at < 10 * 60_000) return hit.status;
	const status = p === 'youtube' ? await youtubeStatus() : await tiktokStatus();
	cache.set(p, {mtime: existsSync(file) ? statSync(file).mtimeMs : 0, at: Date.now(), status});
	return status;
};

export const allAuthStatus = async () =>
	Object.fromEntries(await Promise.all(AUTH_PLATFORMS.map(async (p) => [p, await authStatus(p)] as const))) as Record<
		AuthPlatform,
		AuthStatus
	>;
