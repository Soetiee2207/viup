import {ArrowRight, Clapperboard, Plus} from 'lucide-react';
import {desc, eq} from 'drizzle-orm';
import Link from 'next/link';
import {schema} from '@viup/core';
import type {VideoSpec} from '@viup/video/types';
import {PillarBadge} from '@/components/PillarBadge';
import {getDb} from '@/lib/db';
import {minQaScore} from '@/lib/pillars';

export const dynamic = 'force-dynamic';

export default async function StudioIndexPage() {
	const db = await getDb();
	const rawRows = await db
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
		.limit(50);

	const rows = rawRows.map((r) => {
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

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h1 className="flex items-center gap-2 text-2xl font-bold text-white">
						<Clapperboard className="h-6 w-6 text-fuchsia-400" />
						<span>Trạm Kịch Bản & Storyboard</span>
					</h1>
					<p className="mt-1 text-sm text-slate-400">
						Chọn một kịch bản để chỉnh sửa lời thoại, pose nhân vật 2D, preview stills và render MP4 1080×1920.
					</p>
				</div>
				<Link
					href="/ideas"
					className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-400">
					<Plus className="h-4 w-4" />
					<span>Tạo Kịch Bản Mới</span>
				</Link>
			</div>

			{rows.length === 0 ? (
				<div className="rounded-2xl border border-dashed border-slate-800 bg-[#111520] p-12 text-center text-sm text-slate-400">
					Chưa có kịch bản nào trong cơ sở dữ liệu. Hãy vào <Link href="/ideas" className="text-cyan-400 underline">Radar Ý Tưởng</Link> hoặc <Link href="/" className="text-cyan-400 underline">Tổng Quan</Link> để tạo!
				</div>
			) : (
				<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
					{rows.map((s) => (
						<Link
							key={s.id}
							href={`/studio/${s.id}`}
							className="group flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#111520] p-5 transition hover:border-cyan-500/40">
							<div>
								<div className="flex items-center justify-between gap-2">
									<PillarBadge pillar={s.format} />
									<span className="font-mono text-xs text-slate-500">#{s.id}</span>
								</div>
								<h2 className="mt-3 line-clamp-2 text-base font-bold text-white group-hover:text-cyan-300">
									{s.title}
								</h2>
								<p className="mt-1 line-clamp-2 text-xs text-slate-400">{s.topic}</p>
							</div>

							<div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs">
								{s.qaScore !== null ? (
									<span className="rounded bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
										QA {s.qaScore}/5
									</span>
								) : (
									<span className="text-slate-500">Chưa chấm QA</span>
								)}
								<span className="inline-flex items-center gap-1 font-semibold text-cyan-400">
									<span>Mở Studio</span>
									<ArrowRight className="h-3.5 w-3.5" />
								</span>
							</div>
						</Link>
					))}
				</div>
			)}
		</div>
	);
}
