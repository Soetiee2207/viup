import {AlertTriangle, BarChart3, ExternalLink, RefreshCw} from 'lucide-react';
import Link from 'next/link';
import {readStats, type StatItem} from '@viup/core';
import {refreshStatsNow} from '@/app/actions';
import {ActionButton} from '@/components/ActionButton';

export const dynamic = 'force-dynamic';

const SLOTS = [
	{id: 'sang', label: 'Sáng 6–11h', from: 6, to: 11},
	{id: 'trua', label: 'Trưa 11–14h', from: 11, to: 14},
	{id: 'chieu', label: 'Chiều 14–18h', from: 14, to: 18},
	{id: 'toi', label: 'Tối 18–22h', from: 18, to: 22},
	{id: 'khuya', label: 'Khuya 22–6h', from: 22, to: 30},
];
const vnHour = (iso: string) =>
	Number(new Date(iso).toLocaleString('en-US', {timeZone: 'Asia/Ho_Chi_Minh', hour: 'numeric', hour12: false})) % 24;
const slotOf = (iso: string) => {
	const h = vnHour(iso);
	return SLOTS.find((s) => (h >= s.from && h < s.to) || (h + 24 >= s.from && h + 24 < s.to))!;
};
const MATURE_H = 48;
const ageH = (iso: string) => (Date.now() - new Date(iso).getTime()) / 3_600_000;
const fmt = (n: number) => n.toLocaleString('vi-VN', {maximumFractionDigits: 0});
const pct = (n: number) => `${(n * 100).toLocaleString('vi-VN', {maximumFractionDigits: 1})}%`;
const engagement = (v: StatItem) => (v.views ? (v.likes + v.comments + (v.shares ?? 0)) / v.views : 0);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

type Group = {label: string; n: number; avgViews: number; avgEng: number};
const groupBy = (items: StatItem[], key: (v: StatItem) => string, labels?: string[]): Group[] => {
	const map = new Map<string, StatItem[]>((labels ?? []).map((l) => [l, []]));
	for (const v of items) map.set(key(v), [...(map.get(key(v)) ?? []), v]);
	return [...map].map(([label, vs]) => ({
		label,
		n: vs.length,
		avgViews: avg(vs.map((v) => v.views)),
		avgEng: avg(vs.map(engagement)),
	}));
};

const advice = (slots: Group[], mature: number) => {
	const tried = slots.filter((s) => s.n >= 2);
	if (mature < 6 || tried.length < 2) {
		return `Chưa đủ dữ liệu kết luận khung giờ vàng (mới có ${mature} video đăng hơn 2 ngày). Cần ít nhất 2 khung giờ, mỗi khung ≥ 2 video.`;
	}
	const best = [...tried].sort((a, b) => b.avgViews - a.avgViews)[0];
	const worst = [...tried].sort((a, b) => a.avgViews - b.avgViews)[0];
	const untried = slots.filter((s) => s.n < 2).map((s) => s.label);
	return `Khung ${best.label} đang hiệu quả nhất (${fmt(best.avgViews)} views TB), ${worst.label} thấp nhất (${fmt(worst.avgViews)}). Nên ưu tiên đăng vào ${best.label}${untried.length ? ` và thử thêm ${untried.join(', ')}` : ''}.`;
};

export default async function StatsPage({searchParams}: {searchParams: Promise<{platform?: string}>}) {
	const {platform: picked} = await searchParams;
	const filter = picked === 'tiktok' || picked === 'youtube' ? picked : 'all';

	const snap = readStats();
	const allItems = snap?.items ?? [];
	const items = filter === 'all' ? allItems : allItems.filter((v) => v.platform === filter);
	const mature = items.filter((v) => ageH(v.publishedAt) >= MATURE_H);
	const slots = groupBy(mature, (v) => slotOf(v.publishedAt).label, SLOTS.map((s) => s.label));
	const top = [...items].sort((a, b) => b.views - a.views);
	const maxSlotViews = Math.max(1, ...slots.map((g) => g.avgViews));

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#111520] p-5">
				<div>
					<h1 className="flex items-center gap-2 text-2xl font-bold text-white">
						<BarChart3 className="h-6 w-6 text-cyan-400" />
						<span>Thống Kê TikTok & YouTube Shorts</span>
					</h1>
					<p className="mt-1 text-xs text-slate-400">
						{snap ? `Cập nhật lúc ${new Date(snap.fetchedAt).toLocaleString('vi-VN')}` : 'Chưa lấy số liệu lần nào'}
					</p>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					{(['all', 'tiktok', 'youtube'] as const).map((tab) => (
						<Link
							key={tab}
							href={tab === 'all' ? '/stats' : `/stats?platform=${tab}`}
							className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
								filter === tab
									? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
									: 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
							}`}>
							{tab === 'all'
								? `Tất cả (${allItems.length})`
								: tab === 'tiktok'
									? `TikTok (${allItems.filter((i) => i.platform === 'tiktok').length})`
									: `YouTube (${allItems.filter((i) => i.platform === 'youtube').length})`}
						</Link>
					))}
					<ActionButton
						action={refreshStatsNow}
						label="Cập nhật số liệu"
						busyLabel="Đang đồng bộ..."
						variant="primary"
						icon={<RefreshCw className="h-3.5 w-3.5" />}
					/>
				</div>
			</div>

			{snap &&
				Object.entries(snap.errors).map(([p, e]) => (
					<div key={p} className="flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-200">
						<AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
						<div>
							<strong>{p === 'youtube' ? 'YouTube' : 'TikTok'} chưa lấy được số liệu: </strong>
							{/scope|permission|unauthorized|access_token|invalid_grant/i.test(e)
								? p === 'youtube'
									? 'Token Google OAuth hết hạn hoặc thiếu quyền youtube.readonly — đăng nhập lại ở Cài đặt Studio.'
									: 'Cần bật quyền video.list cho app TikTok rồi đăng nhập lại ở Cài đặt Studio.'
								: e}
						</div>
					</div>
				))}

			<div className="grid gap-4 sm:grid-cols-3">
				<div className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
					<div className="text-xs text-slate-400">Tổng lượt xem ({items.length} video)</div>
					<div className="mt-2 text-3xl font-bold text-white">{fmt(items.reduce((a, v) => a + v.views, 0))}</div>
				</div>
				<div className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
					<div className="text-xs text-slate-400">Trung bình / video</div>
					<div className="mt-2 text-3xl font-bold text-cyan-300">{fmt(avg(items.map((v) => v.views)))}</div>
				</div>
				<div className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
					<div className="text-xs text-slate-400">Tỷ lệ tương tác TB</div>
					<div className="mt-2 text-3xl font-bold text-emerald-300">{pct(avg(items.map(engagement)))}</div>
				</div>
			</div>

			<section className="rounded-2xl border border-slate-800 bg-[#111520] p-5 space-y-4">
				<div>
					<h2 className="text-base font-bold text-white">Hiệu quả theo khung giờ đăng</h2>
					<p className="mt-1 text-xs text-cyan-300">{advice(slots, mature.length)}</p>
				</div>
				<div className="space-y-3">
					{slots.map((g) => (
						<div key={g.label} className="grid items-center gap-3 sm:grid-cols-12">
							<div className="text-xs font-medium text-slate-300 sm:col-span-3">{g.label}</div>
							<div className="sm:col-span-6">
								<div className="h-6 overflow-hidden rounded-lg bg-slate-900">
									{g.n > 0 && (
										<div
											className="flex h-full items-center bg-gradient-to-r from-cyan-500 to-fuchsia-500 px-2 text-[11px] font-bold text-slate-950"
											style={{width: `${Math.max(8, (g.avgViews / maxSlotViews) * 100)}%`}}>
											{fmt(g.avgViews)}
										</div>
									)}
								</div>
							</div>
							<div className="flex justify-between text-xs text-slate-400 sm:col-span-3">
								<span>{g.n} video</span>
								<span>{g.n ? pct(g.avgEng) : '—'}</span>
							</div>
						</div>
					))}
				</div>
			</section>

			<section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
				<h2 className="mb-4 text-base font-bold text-white">Chi tiết từng video</h2>
				{top.length === 0 ? (
					<p className="text-sm text-slate-400">Chưa có video nào được đồng bộ thống kê cho bộ lọc này.</p>
				) : (
					<div className="overflow-x-auto">
						<table className="w-full text-left text-xs">
							<thead className="border-b border-slate-800 text-slate-400">
								<tr>
									<th className="py-2.5 pr-4">Nền tảng</th>
									<th className="py-2.5 pr-4">Video</th>
									<th className="py-2.5 pr-4">Đăng lúc</th>
									<th className="py-2.5 pr-4 text-right">Xem</th>
									<th className="py-2.5 pr-4 text-right">Thích</th>
									<th className="py-2.5 pr-4 text-right">B.luận</th>
									<th className="py-2.5 pr-4 text-right">Chia sẻ</th>
									<th className="py-2.5 text-right">Tương tác</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-slate-800/70">
								{top.map((v) => (
									<tr key={`${v.platform}-${v.id}`} className="hover:bg-slate-900/50">
										<td className="py-2.5 pr-4">
											<span
												className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
													v.platform === 'youtube'
														? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
														: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
												}`}>
												{v.platform === 'youtube' ? 'YouTube' : 'TikTok'}
											</span>
										</td>
										<td className="py-2.5 pr-4">
											<a
												href={v.url}
												target="_blank"
												rel="noreferrer"
												className="inline-flex items-center gap-1 font-medium text-white hover:text-cyan-300">
												<span>{v.title}</span>
												<ExternalLink className="h-3 w-3 text-slate-500" />
											</a>
										</td>
										<td className="py-2.5 pr-4 text-slate-400">
											{new Date(v.publishedAt).toLocaleString('vi-VN', {
												timeZone: 'Asia/Ho_Chi_Minh',
												hour: '2-digit',
												minute: '2-digit',
												day: '2-digit',
												month: '2-digit',
											})}
										</td>
										<td className="py-2.5 pr-4 text-right font-mono text-white">{fmt(v.views)}</td>
										<td className="py-2.5 pr-4 text-right font-mono text-slate-300">{fmt(v.likes)}</td>
										<td className="py-2.5 pr-4 text-right font-mono text-slate-300">{fmt(v.comments)}</td>
										<td className="py-2.5 pr-4 text-right font-mono text-slate-300">
											{v.shares === undefined ? '—' : fmt(v.shares)}
										</td>
										<td className="py-2.5 text-right font-mono text-emerald-300">{pct(engagement(v))}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</section>
		</div>
	);
}
