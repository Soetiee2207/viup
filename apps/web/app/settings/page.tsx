import {existsSync, statSync} from 'node:fs';
import {readPublishSettings, schema, secretsPath} from '@viup/core';
import {allAuthStatus, AUTH_PLATFORMS} from '@/lib/auth';
import {getDb} from '@/lib/db';
import {PLATFORM_LABEL} from '@/lib/viup';
import {saveSettings} from '../actions';
import {ReloginButton} from '../ui';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
	const db = await getDb();
	const [channel] = await db.select().from(schema.channels).limit(1);
	const drafts = readPublishSettings();
	const fun = Math.round((channel?.formats['fun-fact'] ?? 0.6) * 100);
	const auth = await allAuthStatus();
	const tokenTime = (p: string) => {
		const f = secretsPath(`${p}_token.json`);
		return existsSync(f) ? statSync(f).mtimeMs : 0;
	};

	return (
		<>
			<div className="card" id="ket-noi">
				<h2>Kết nối nền tảng</h2>
				<ul className="plain logins">
					{AUTH_PLATFORMS.map((p) => (
						<li key={p} className="row">
							<span>
								<b>{PLATFORM_LABEL[p]}</b>{' '}
								<span className={auth[p].ok ? 'badge ok' : 'badge warn'}>
									{auth[p].ok ? '✓' : '⚠'} {auth[p].message}
								</span>
								{auth[p].expiresAt ? <span className="muted small"> · phải đăng nhập lại trước {new Date(auth[p].expiresAt).toLocaleDateString('vi-VN')}</span> : null}
							</span>
							<ReloginButton platform={p} version={tokenTime(p)} primary={!auth[p].ok} />
						</li>
					))}
				</ul>
				<p className="muted small">
					Bấm “Đăng nhập lại” → trình duyệt mở trang đăng nhập → chọn đúng tài khoản của kênh → xong quay lại đây, trạng thái tự cập nhật. YouTube hết hạn sau 7 ngày nếu
					app Google Cloud còn ở chế độ <i>Testing</i> — chuyển sang <i>In production</i> (docs/SETUP_APIS.md mục 2A) thì không phải đăng nhập lại hằng tuần nữa.
				</p>
			</div>
			<div className="card">
				<h2>Cài đặt kênh</h2>
				<form action={saveSettings} className="settings">
					<label>
						<span>Số video mỗi ngày</span>
						<input type="number" name="videosPerDay" min={1} max={10} defaultValue={channel?.videosPerDay ?? 3} />
					</label>
					<label>
						<span>Tỉ lệ “Sự thật thú vị” (%) — phần còn lại là Cung hoàng đạo</span>
						<input type="number" name="funFact" min={0} max={100} step={10} defaultValue={fun} />
					</label>
					<label className="check">
						<input type="checkbox" name="active" defaultChecked={channel?.active ?? true} />
						<span>Tự động làm video theo giờ (bỏ tick = tạm dừng)</span>
					</label>
					<label className="check">
						<input type="checkbox" name="draftTiktok" defaultChecked={drafts.tiktok} />
						<span>Tự đẩy video hôm nay vào nháp TikTok</span>
					</label>
					<label className="check">
						<input type="checkbox" name="draftYoutube" defaultChecked={drafts.youtube} />
						<span>Tự đẩy video hôm nay lên YouTube ở chế độ riêng tư</span>
					</label>
					<button className="btn primary">Lưu</button>
				</form>
				<p className="muted small">
					Giờ tự chạy: 7:00 và 15:30 mỗi ngày (15:30 để chạy bù khi lượt Gemini đã reset). Mỗi lần chỉ làm đủ video cho hôm nay và ngày mai. Gemini free ~20 lượt/ngày cho bản
					chính, mỗi video tốn 2–7 lượt; nhiều hơn ~5 video/ngày thì tool sẽ dùng bản lite (kém hơn).
				</p>
			</div>
		</>
	);
}
