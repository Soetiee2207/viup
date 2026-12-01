'use client';

import {
	ArrowRight,
	ExternalLink,
	Flame,
	Globe,
	Loader2,
	Radar,
	Sparkles,
	Trash2,
	Wand2,
} from 'lucide-react';
import {useRouter} from 'next/navigation';
import {useMemo, useState} from 'react';
import {rejectIdea} from '@/app/actions';
import {PillarBadge} from '@/components/PillarBadge';
import {PILLARS} from '@/lib/pillars';

export interface IdeaRow {
	id: number;
	format: string;
	title: string;
	summary: string;
	sourceUrl: string | null;
	score: number | null;
}

interface AngleOption {
	title: string;
	pillar: string;
	hook: string;
	angle: string;
	visualPlan: string;
	curiosityGap: string;
}

export function RadarClient({initialIdeas}: {initialIdeas: IdeaRow[]}) {
	const router = useRouter();
	const [activePillar, setActivePillar] = useState<string>('all');
	const [discoverBusy, setDiscoverBusy] = useState(false);
	const [discoverMsg, setDiscoverMsg] = useState('');

	const [customInput, setCustomInput] = useState('');
	const [customPillar, setCustomPillar] = useState<string>('');
	const [anglesBusy, setAnglesBusy] = useState(false);
	const [anglesError, setAnglesError] = useState('');
	const [angleResult, setAngleResult] = useState<{
		subjectSummary: string;
		sources: {title: string; url: string}[];
		angles: AngleOption[];
	} | null>(null);

	const [creatingKey, setCreatingKey] = useState<string | null>(null);

	const filteredIdeas = useMemo(
		() => (activePillar === 'all' ? initialIdeas : initialIdeas.filter((i) => i.format === activePillar)),
		[activePillar, initialIdeas],
	);

	const handleDiscover = async () => {
		setDiscoverBusy(true);
		setDiscoverMsg('');
		try {
			const res = await fetch('/api/ideas/discover', {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify(activePillar === 'all' ? {} : {pillar: activePillar}),
			});
			const data = await res.json();
			if (!res.ok || !data.ok) {
				setDiscoverMsg(data.error ?? 'Lỗi khi quét trend.');
				return;
			}
			setDiscoverMsg(`Đã quét ${data.crawledCount} nguồn, thêm ${data.added} ý tưởng mới!`);
			router.refresh();
		} catch (err) {
			setDiscoverMsg(err instanceof Error ? err.message : 'Lỗi kết nối.');
		} finally {
			setDiscoverBusy(false);
		}
	};

	const handleGenerateAngles = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!customInput.trim()) return;
		setAnglesBusy(true);
		setAnglesError('');
		try {
			const res = await fetch('/api/ideas/angles', {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({
					input: customInput.trim(),
					pillar: customPillar || undefined,
				}),
			});
			const data = await res.json();
			if (!res.ok || !data.ok) {
				setAnglesError(data.error ?? 'Không thể phân tích chủ đề này.');
				return;
			}
			setAngleResult({
				subjectSummary: data.subjectSummary,
				sources: data.sources ?? [],
				angles: data.angles ?? [],
			});
		} catch (err) {
			setAnglesError(err instanceof Error ? err.message : 'Lỗi kết nối.');
		} finally {
			setAnglesBusy(false);
		}
	};

	const handleCreateFromIdea = async (idea: IdeaRow) => {
		setCreatingKey(`idea-${idea.id}`);
		try {
			const res = await fetch('/api/ideas/create-script', {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({ideaId: idea.id}),
			});
			const data = await res.json();
			if (res.ok && data.ok) {
				router.push(`/studio/${data.scriptId}`);
				return;
			}
			alert(data.error ?? 'Không thể tạo kịch bản.');
		} finally {
			setCreatingKey(null);
		}
	};

	const handleCreateFromAngle = async (angle: AngleOption, index: number) => {
		setCreatingKey(`angle-${index}`);
		try {
			const isUrl = /^https?:\/\//i.test(customInput.trim());
			const res = await fetch('/api/ideas/create-script', {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({
					topic: angle.title,
					format: angle.pillar,
					sourceUrl: isUrl ? customInput.trim() : angleResult?.sources?.[0]?.url,
					sourceText: angleResult?.subjectSummary,
					angleHint: `Hook: ${angle.hook}\nGóc kể: ${angle.angle}\nVisual: ${angle.visualPlan}\nCuriosity gap: ${angle.curiosityGap}`,
				}),
			});
			const data = await res.json();
			if (res.ok && data.ok) {
				router.push(`/studio/${data.scriptId}`);
				return;
			}
			alert(data.error ?? 'Không thể tạo kịch bản từ góc này.');
		} finally {
			setCreatingKey(null);
		}
	};

	return (
		<div className="space-y-6">
			{/* Header + Quét Trend */}
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h1 className="flex items-center gap-2 text-2xl font-bold text-white">
						<Radar className="h-6 w-6 text-cyan-400" />
						<span>Radar Ý Tưởng Gen Z</span>
					</h1>
					<p className="mt-1 text-sm text-slate-400">
						Tìm chủ đề thật từ Reddit, Google Trends VN, Google News & Wikipedia, hoặc đưa link bất kỳ để AI tách 3 góc kể chuyện.
					</p>
				</div>
				<div className="flex items-center gap-3">
					<button
						type="button"
						disabled={discoverBusy}
						onClick={handleDiscover}
						className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-110 disabled:opacity-60">
						{discoverBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flame className="h-4 w-4" />}
						<span>{discoverBusy ? 'Đang quét nguồn trend...' : 'Quét Trend Mới'}</span>
					</button>
				</div>
			</div>

			{discoverMsg && (
				<div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-sm text-cyan-200">
					{discoverMsg}
				</div>
			)}

			{/* Bộ tìm 3 góc kịch bản từ chủ đề / link */}
			<section className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
				<div className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
					<Sparkles className="h-4 w-4 text-fuchsia-400" />
					<span>Từ Chủ Đề / Link Bất Kỳ → 3 Góc Kịch Bản Viral</span>
				</div>
				<form onSubmit={handleGenerateAngles} className="flex flex-col gap-3 md:flex-row">
					<input
						type="text"
						value={customInput}
						onChange={(e) => setCustomInput(e.target.value)}
						placeholder="Dán link Wikipedia / Reddit / báo, hoặc nhập chủ đề bạn tò mò..."
						className="flex-1 rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-fuchsia-400 focus:outline-none"
					/>
					<select
						value={customPillar}
						onChange={(e) => setCustomPillar(e.target.value)}
						className="rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-200 focus:border-fuchsia-400 focus:outline-none">
						<option value="">Tự chọn Pillar phù hợp</option>
						{PILLARS.map((p) => (
							<option key={p.id} value={p.id}>
								{p.label}
							</option>
						))}
					</select>
					<button
						type="submit"
						disabled={anglesBusy || !customInput.trim()}
						className="inline-flex items-center justify-center gap-2 rounded-xl border border-fuchsia-500/40 bg-fuchsia-500/20 px-4 py-2.5 text-sm font-semibold text-fuchsia-200 transition hover:bg-fuchsia-500/30 disabled:opacity-50">
						{anglesBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
						<span>{anglesBusy ? 'Đang tách góc...' : 'Đề Xuất 3 Góc'}</span>
					</button>
				</form>

				{anglesError && <p className="mt-3 text-xs text-rose-400">{anglesError}</p>}

				{angleResult && (
					<div className="mt-5 space-y-4 border-t border-slate-800 pt-4">
						<div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 text-xs text-slate-300">
							<div className="font-semibold text-white">Tóm tắt nguồn đã đọc:</div>
							<p className="mt-1 leading-relaxed text-slate-300">{angleResult.subjectSummary}</p>
							{angleResult.sources.length > 0 && (
								<div className="mt-2 flex flex-wrap gap-2">
									{angleResult.sources.map((src, i) => (
										<a
											key={i}
											href={src.url}
											target="_blank"
											rel="noreferrer"
											className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-cyan-300 hover:border-cyan-500/40">
											<Globe className="h-3 w-3" />
											<span className="max-w-[200px] truncate">{src.title || src.url}</span>
										</a>
									))}
								</div>
							)}
						</div>

						<div className="grid gap-4 lg:grid-cols-3">
							{angleResult.angles.map((a, idx) => (
								<div
									key={idx}
									className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/80 p-4">
									<div className="space-y-2.5">
										<div className="flex items-center justify-between gap-2">
											<PillarBadge pillar={a.pillar} />
											<span className="text-[11px] font-semibold text-slate-500">Góc #{idx + 1}</span>
										</div>
										<h3 className="text-sm font-bold text-white">{a.title}</h3>
										<div className="rounded-lg bg-slate-950/70 p-2.5 text-xs">
											<span className="font-semibold text-cyan-300">Hook 3s: </span>
											<span className="text-slate-200">{a.hook}</span>
										</div>
										<p className="text-xs leading-relaxed text-slate-300">{a.angle}</p>
										<p className="text-[11px] text-slate-400">
											<strong className="text-slate-300">Visual 2D:</strong> {a.visualPlan}
										</p>
										<p className="text-[11px] text-fuchsia-300">
											<strong>Curiosity Gap:</strong> {a.curiosityGap}
										</p>
									</div>

									<button
										type="button"
										disabled={creatingKey !== null}
										onClick={() => handleCreateFromAngle(a, idx)}
										className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50">
										{creatingKey === `angle-${idx}` ? (
											<Loader2 className="h-3.5 w-3.5 animate-spin" />
										) : (
											<ArrowRight className="h-3.5 w-3.5" />
										)}
										<span>{creatingKey === `angle-${idx}` ? 'Đang lên kịch bản...' : 'Lên Kịch Bản Góc Này'}</span>
									</button>
								</div>
							))}
						</div>
					</div>
				)}
			</section>

			{/* Filter Tabs 4 Pillar */}
			<div className="flex flex-wrap items-center gap-2">
				<button
					type="button"
					onClick={() => setActivePillar('all')}
					className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
						activePillar === 'all'
							? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
							: 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
					}`}>
					Tất cả ({initialIdeas.length})
				</button>
				{PILLARS.map((p) => {
					const count = initialIdeas.filter((i) => i.format === p.id).length;
					const active = activePillar === p.id;
					return (
						<button
							key={p.id}
							type="button"
							onClick={() => setActivePillar(p.id)}
							className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
								active
									? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
									: 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
							}`}>
							{p.label} ({count})
						</button>
					);
				})}
			</div>

			{/* Danh sách ý tưởng */}
			{filteredIdeas.length === 0 ? (
				<div className="rounded-2xl border border-dashed border-slate-800 bg-[#111520] p-10 text-center text-sm text-slate-400">
					Chưa có ý tưởng mới ở mục này. Bấm <strong className="text-white">Quét Trend Mới</strong> để crawler tự tìm!
				</div>
			) : (
				<div className="grid gap-4 md:grid-cols-2">
					{filteredIdeas.map((idea) => (
						<article
							key={idea.id}
							className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#111520] p-5 transition hover:border-slate-700">
							<div>
								<div className="flex flex-wrap items-center justify-between gap-2">
									<div className="flex items-center gap-2">
										<PillarBadge pillar={idea.format} />
									</div>
									{idea.score !== null && (
										<span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs font-bold text-emerald-300">
											Score {idea.score}
										</span>
									)}
								</div>

								<h2 className="mt-3 text-base font-bold text-white">{idea.title}</h2>
								{idea.summary && (
									<p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-400">{idea.summary}</p>
								)}
							</div>

							<div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
								<div className="flex items-center gap-2">
									{idea.sourceUrl && (
										<a
											href={idea.sourceUrl}
											target="_blank"
											rel="noreferrer"
											className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs text-slate-300 hover:border-slate-600 hover:text-white">
											<ExternalLink className="h-3.5 w-3.5" />
											<span>Nguồn gốc</span>
										</a>
									)}
									<button
										type="button"
										onClick={async () => {
											await rejectIdea(idea.id);
											router.refresh();
										}}
										className="inline-flex items-center gap-1 rounded-lg border border-slate-800 px-2.5 py-1.5 text-xs text-slate-400 hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-300">
										<Trash2 className="h-3.5 w-3.5" />
										<span>Bỏ qua</span>
									</button>
								</div>

								<button
									type="button"
									disabled={creatingKey !== null}
									onClick={() => handleCreateFromIdea(idea)}
									className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50">
									{creatingKey === `idea-${idea.id}` ? (
										<Loader2 className="h-3.5 w-3.5 animate-spin" />
									) : (
										<ArrowRight className="h-3.5 w-3.5" />
									)}
									<span>{creatingKey === `idea-${idea.id}` ? 'Đang viết...' : 'Lên Kịch Bản'}</span>
								</button>
							</div>
						</article>
					))}
				</div>
			)}
		</div>
	);
}
