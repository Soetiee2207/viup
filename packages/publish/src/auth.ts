// Trạng thái đăng nhập từng nền tảng cho app (trang Cài đặt): token còn dùng được không, hết hạn khi nào
export type AuthStatus = {ok: boolean; message: string; expiresAt?: number};

// Không đăng nhập xong trên trình duyệt trong 5 phút thì thôi, để lần bấm sau không bị kẹt cổng
export const AUTH_TIMEOUT_MS = 5 * 60_000;
export const authTimeout = (reject: (e: Error) => void, close: () => void) =>
	setTimeout(() => {
		close();
		reject(new Error('Quá 5 phút chưa đăng nhập xong — bấm đăng nhập lại'));
	}, AUTH_TIMEOUT_MS).unref();

export const statusFromError = (e: unknown): AuthStatus => {
	const msg = e instanceof Error ? e.message : String(e);
	if (/Chưa đăng nhập/.test(msg)) return {ok: false, message: 'Chưa đăng nhập'};
	if (/invalid_grant|expired|hết hạn|revoked/i.test(msg)) return {ok: false, message: 'Phiên đăng nhập đã hết hạn — cần đăng nhập lại'};
	return {ok: false, message: msg.slice(0, 200)};
};
