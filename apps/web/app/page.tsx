import {ArrowRight, Clapperboard, Film, Radar, Sparkles} from 'lucide-react';
import {desc, eq, sql} from 'drizzle-orm';
import Link from 'next/link';
import {schema} from '@viup/core';
import type {VideoSpec} from '@viup/video/types';
import {DashboardQuickCreate} from '@/components/DashboardQuickCreate';
import {PillarBadge} from '@/components/PillarBadge';
import {getDb} from '@/lib/db';
import {minQaScore} from '@/lib/pillars';
import {listDays, listVideos} from '@/lib/viup';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
	const db = await getDb();
	const rawScripts = await db
		.select({
			id: schema.scripts.id,
			spec: schema.scripts.spec,
			qaReport: schema.scripts.qaReport,
			status: schema.scripts.status,
			topic: schema.ideas.title,
			format: schema.ideas.format,
		})
		.from(schema.scripts)
		.innerJoin(schema.ideas, eq(schema.scripts.ideaId, schema.ideas.id))
		.orderBy(desc(schema.scripts.id))
		.limit(6);

	const recentScripts = rawScripts.map((r) => {
		const spec = (typeof r.spec === 'string' ? JSON.parse(r.spec) : r.spec) as VideoSpec;
		return {
			id: r.id,
			title: spec?.title || r.topic,
			topic: r.topic,
			format: r.format,
			qaScore: minQaScore(r.qaReport),
			status: r.status,
		};
	});

	const [{ideasCount}] = await db
		.select({ideasCount: sql<number>`count(*)`})
		.from(schema.ideas)
		.where(eq(schema.ideas.status, 'new'));

	const [{scriptsCount}] = await db.select({scriptsCount: sql<number>`count(*)`}).from(schema.scripts);

	const days = listDays();
	const latestDay = days[0];
	const latestVideos = latestDay ? listVideos(latestDay) : [];
	const totalVideos = days.reduce((sum, d) => sum + listVideos(d).length, 0);

	return (
		<div className="space-y-8">
			<DashboardQuickCreate />

			<section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				<Link
					href="/ideas"
					className="group rounded-2xl border border-slate-800/90 bg-[#111520] p-5 transition hover:border-cyan-500/40">
					<div className="flex items-center justify-between">
						<span className="text-xs font-medium text-slate-400">Ý Tưởng Mới Trên Radar</span>
						<Radar className="h-4 w-4 text-cyan-400" />
					</div>
					<div className="mt-3 text-3xl font-bold text-white">{ideasCount}</div>
					<div className="mt-2 inline-flex items-center gap-1 text-xs text-cyan-400 group-hover:underline">
						<span>Mở Radar Ý Tưởng</span>
						<ArrowRight className="h-3.5 w-3.5" />
					</div>
				</Link>

				<Link
					href="/studio"
					className="group rounded-2xl border border-slate-800/90 bg-[#111520] p-5 transition hover:border-fuchsia-500/40">
					<div className="flex items-center justify-between">
						<span className="text-xs font-medium text-slate-400">Kịch Bản Đã Lưu</span>
						<Clapperboard className="h-4 w-4 text-fuchsia-400" />
					</div>
					<div className="mt-3 text-3xl font-bold text-white">{scriptsCount}</div>
					<div className="mt-2 inline-flex items-center gap-1 text-xs text-fuchsia-300 group-hover:underline">
						<span>Vào Trạm Kịch Bản</span>
						<ArrowRight className="h-3.5 w-3.5" />
					</div>
				</Link>

				<Link
					href="/videos"
					className="group rounded-2xl border border-slate-800/90 bg-[#111520] p-5 transition hover:border-emerald-500/40">
					<div className="flex items-center justify-between">
						<span className="text-xs font-medium text-slate-400">Video Đã Render</span>
						<Film className="h-4 w-4 text-emerald-400" />
					</div>
					<div className="mt-3 text-3xl font-bold text-white">{totalVideos}</div>
					<div className="mt-2 inline-flex items-center gap-1 text-xs text-emerald-300 group-hover:underline">
						<span>Xem Thư Viện & Safe-Zone</span>
						<ArrowRight className="h-3.5 w-3.5" />
					</div>
				</Link>

				<Link
					href="/settings"
					className="group rounded-2xl border border-slate-800/90 bg-[#111520] p-5 transition hover:border-amber-500/40">
					<div className="flex items-center justify-between">
						<span className="text-xs font-medium text-slate-400">Cấu Hình AI & Giọng Đọc</span>
						<Sparkles className="h-4 w-4 text-amber-400" />
					</div>
					<div className="mt-3 text-lg font-bold text-white">Studio Ready</div>
					<div className="mt-3 inline-flex items-center gap-1 text-xs text-amber-300 group-hover:underline">
						<span>Đổi Model agy & TTS</span>
						<ArrowRight className="h-3.5 w-3.5" />
					</div>
				</Link>
			</section>

			<div className="grid gap-6 lg:grid-cols-2">
				<section className="rounded-2xl border border-slate-800/90 bg-[#111520] p-5">
					<div className="mb-4 flex items-center justify-between">
						<h2 className="text-base font-bold text-white">Kịch Bản Gần Đây</h2>
						<Link href="/studio" className="text-xs font-medium text-cyan-400 hover:underline">
							Xem tất cả →
						</Link>
					</div>
					{recentScripts.length === 0 ? (
						<p className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-sm text-slate-400">
							Chưa có kịch bản nào. Nhập chủ đề ở trên hoặc quét Radar Ý Tưởng để bắt đầu!
						</p>
					) : (
						<div className="space-y-3">
							{recentScripts.map((s) => (
								<Link
									key={s.id}
									href={`/studio/${s.id}`}
									className="flex items-start justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-900/60 p-3.5 transition hover:border-cyan-500/40 hover:bg-slate-900">
									<div className="min-w-0 flex-1">
										<div className="flex flex-wrap items-center gap-2">
											<PillarBadge pillar={s.format} />
											{s.qaScore !== null && (
												<span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-300">
													QA {s.qaScore}/5
												</span>
											)}
										</div>
										<div className="mt-1.5 truncate text-sm font-semibold text-white">{s.title}</div>
										<div className="truncate text-xs text-slate-400">{s.topic}</div>
									</div>
									<ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-500" />
								</Link>
							))}
						</div>
					)}
				</section>

				<section className="rounded-2xl border border-slate-800/90 bg-[#111520] p-5">
					<div className="mb-4 flex items-center justify-between">
						<h2 className="text-base font-bold text-white">
							Video Mới Nhất {latestDay ? `(${latestDay})` : ''}
						</h2>
						<Link href="/videos" className="text-xs font-medium text-cyan-400 hover:underline">
							Mở Thư Viện 9:16 →
						</Link>
					</div>
					{latestVideos.length === 0 ? (
						<p className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-sm text-slate-400">
							Chưa có video nào được render. Chọn một kịch bản trong Trạm Kịch Bản để render MP4!
						</p>
					) : (
						<div className="grid gap-3 sm:grid-cols-2">
							{latestVideos.slice(0, 4).map((v) => (
								<Link
									key={v.file}
									href={`/videos?day=${latestDay}&file=${encodeURIComponent(v.file)}`}
									className="group overflow-hidden rounded-xl border border-slate-800/80 bg-slate-900/60 p-3 transition hover:border-cyan-500/40">
									<div className="flex items-center justify-between gap-2 text-xs">
										<span className="font-mono text-slate-400">{v.file}</span>
										<span className="text-slate-500">{v.sizeMb.toFixed(1)} MB</span>
									</div>
									<div className="mt-1.5 line-clamp-2 text-sm font-semibold text-white group-hover:text-cyan-300">
										{v.title || v.topic || v.name}
									</div>
									<div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
										{v.format && <PillarBadge pillar={v.format} />}
										{v.posted.tiktok && <span className="text-emerald-300">Đã đăng TikTok</span>}
									</div>
								</Link>
							))}
						</div>
					)}
				</section>
			</div>
		</div>
	);
}
