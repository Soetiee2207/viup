'use client';

import {ExternalLink, Loader2, Settings} from 'lucide-react';
import Link from 'next/link';
import {useState} from 'react';
import type {AuthPlatform} from '@/lib/auth';

const PLATFORM_META: Record<AuthPlatform, {name: string; hash: string; configHint: string}> = {
	tiktok: {
		name: 'TikTok',
		hash: '/settings#tiktok-auth',
		configHint: 'Điền TikTok Client Key ngay',
	},
	youtube: {
		name: 'YouTube',
		hash: '/settings#youtube-auth',
		configHint: 'Cấu hình Google OAuth ngay',
	},
};

export function ReloginButton({
	platform,
	label,
	compact = false,
}: {
	platform: AuthPlatform;
	label?: string;
	compact?: boolean;
}) {
	const meta = PLATFORM_META[platform];
	const buttonLabel = label ?? `Đăng nhập ${meta.name}`;
	const [opening, setOpening] = useState(false);
	const [error, setError] = useState('');
	const [missingConfig, setMissingConfig] = useState(false);
	const [authUrl, setAuthUrl] = useState('');

	const handleConnect = async () => {
		setOpening(true);
		setError('');
		setMissingConfig(false);
		setAuthUrl('');
		try {
			const res = await fetch(`/api/auth/${platform}`, {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({action: 'start-auth'}),
			});
			const data = (await res.json()) as {
				ok?: boolean;
				authUrl?: string;
				error?: string;
				missingConfig?: boolean;
			};
			if (!res.ok || !data.ok || !data.authUrl) {
				setError(data.error ?? `Không thể khởi tạo đăng nhập ${meta.name}`);
				setMissingConfig(Boolean(data.missingConfig));
				return;
			}
			setAuthUrl(data.authUrl);
			window.open(data.authUrl, '_blank', 'noopener,noreferrer');
		} catch (e) {
			setError(e instanceof Error ? e.message : 'Lỗi kết nối máy chủ');
		} finally {
			setOpening(false);
		}
	};

	if (compact) {
		return (
			<div className="inline-flex items-center gap-2">
				<button
					type="button"
					disabled={opening}
					onClick={handleConnect}
					className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-60">
					{opening ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ExternalLink className="h-3.5 w-3.5" />}
					<span>{opening ? 'Đang mở...' : buttonLabel}</span>
				</button>
				{error && (
					<Link
						href={meta.hash}
						title={error}
						className="text-[11px] font-medium text-rose-300 underline hover:text-rose-200">
						Cấu hình →
					</Link>
				)}
			</div>
		);
	}

	return (
		<div className="space-y-2">
			<button
				type="button"
				disabled={opening}
				onClick={handleConnect}
				className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-60">
				{opening ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ExternalLink className="h-3.5 w-3.5" />}
				<span>{opening ? 'Đang chuẩn bị link...' : buttonLabel}</span>
			</button>

			{authUrl && (
				<div className="text-[11px] text-cyan-300">
					Trình duyệt không tự mở?{' '}
					<a href={authUrl} target="_blank" rel="noreferrer" className="font-semibold underline hover:text-cyan-200">
						Bấm vào đây để mở trang đăng nhập {meta.name} →
					</a>
				</div>
			)}

			{error && (
				<div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-2 text-[11px] text-rose-200">
					<div>{error}</div>
					{missingConfig && (
						<Link
							href={meta.hash}
							className="mt-1 inline-flex items-center gap-1 font-semibold text-amber-300 underline">
							<Settings className="h-3 w-3" />
							<span>{meta.configHint}</span>
						</Link>
					)}
				</div>
			)}
		</div>
	);
}
