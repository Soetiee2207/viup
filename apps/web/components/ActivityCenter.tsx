'use client';

import {
	Activity,
	AlertCircle,
	ArrowRight,
	CheckCircle2,
	Clapperboard,
	Eye,
	FileText,
	Film,
	Image as ImageIcon,
	KeyRound,
	Loader2,
	Mic,
	Radar,
	ScrollText,
	Sparkles,
	StopCircle,
	Wand2,
	X,
} from 'lucide-react';
import Link from 'next/link';
import {useCallback, useEffect, useState} from 'react';
import type {StudioTask, TaskType} from '@/lib/tasks';

const TYPE_ICON: Record<TaskType, React.ComponentType<{className?: string}>> = {
	render: Film,
	stills: ImageIcon,
	tts: Mic,
	discover: Radar,
	angles: Sparkles,
	script: Clapperboard,
	drafts: FileText,
	stats: Activity,
	auth: KeyRound,
	'visual-qa': Eye,
	direct: Wand2,
};

export function ActivityCenter() {
	const [open, setOpen] = useState(false);
	const [tasks, setTasks] = useState<StudioTask[]>([]);
	const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
	const [cancellingId, setCancellingId] = useState<string | null>(null);

	const runningTasks = tasks.filter((t) => t.status === 'running');
	const runningCount = runningTasks.length;

	const fetchJobs = useCallback(async () => {
		try {
			const res = await fetch('/api/jobs', {cache: 'no-store'});
			if (!res.ok) return;
			const data = (await res.json()) as {ok?: boolean; tasks?: StudioTask[]};
			if (data.ok && Array.isArray(data.tasks)) {
				setTasks(data.tasks);
			}
		} catch {
			// Bỏ qua lỗi mạng tạm thời khi polling.
		}
	}, []);

	useEffect(() => {
		fetchJobs();
	}, [fetchJobs]);

	useEffect(() => {
		const intervalMs = runningCount > 0 || open ? 1500 : 6000;
		const timer = setInterval(fetchJobs, intervalMs);
		return () => clearInterval(timer);
	}, [runningCount, open, fetchJobs]);

	const handleCancel = async (id: string) => {
		setCancellingId(id);
		try {
			await fetch(`/api/jobs/${id}/cancel`, {method: 'POST'});
			await fetchJobs();
		} finally {
			setCancellingId(null);
		}
	};

	const activePrimary = runningTasks[0];

	return (
		<div className="relative">
			<button
				type="button"
				onClick={() => {
					setOpen((v) => !v);
					fetchJobs();
				}}
				className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition ${
					runningCount > 0
						? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
						: 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-700 hover:text-white'
				}`}>
				{runningCount > 0 ? (
					<span className="relative flex h-2.5 w-2.5">
						<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
						<span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyan-400" />
					</span>
				) : (
					<Activity className="h-3.5 w-3.5 text-slate-400" />
				)}
				<span>
					{runningCount > 0
						? `Đang chạy (${runningCount}) · ${activePrimary?.progress ?? 0}%`
						: `Tiến trình (${tasks.length})`}
				</span>
			</button>

			{open && (
				<div className="fixed inset-x-3 top-14 z-50 rounded-2xl border border-slate-700/80 bg-[#0e131f] shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-10 sm:w-[440px]">
					<div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
						<div className="flex items-center gap-2 text-sm font-bold text-white">
							<Activity className="h-4 w-4 text-cyan-400" />
							<span>Tiến Trình Đang Chạy Ngầm</span>
						</div>
						<div className="flex items-center gap-2">
							<Link
								href="/logs"
								onClick={() => setOpen(false)}
								className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:text-white">
								<ScrollText className="h-3 w-3" />
								<span>Nhật ký</span>
							</Link>
							<button
								type="button"
								onClick={() => setOpen(false)}
								className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white">
								<X className="h-4 w-4" />
							</button>
						</div>
					</div>

					<div className="max-h-[420px] space-y-2.5 overflow-y-auto p-3">
						{tasks.length === 0 ? (
							<div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
								Chưa có tiến trình nào chạy trong phiên Studio này.
							</div>
						) : (
							tasks.map((task) => {
								const Icon = TYPE_ICON[task.type] ?? Activity;
								const isLogOpen = expandedLogId === task.id;
								return (
									<div key={task.id} className="rounded-xl border border-slate-800/90 bg-slate-900/70 p-3 text-xs">
										<div className="flex items-start justify-between gap-2">
											<div className="flex min-w-0 items-start gap-2">
												<Icon
													className={`mt-0.5 h-4 w-4 shrink-0 ${
														task.status === 'running'
															? 'text-cyan-400'
															: task.status === 'done'
																? 'text-emerald-400'
																: 'text-rose-400'
													}`}
												/>
												<div className="min-w-0">
													<div className="truncate font-semibold text-white">{task.title}</div>
													<div className="mt-0.5 text-[11px] text-slate-400">{task.stage}</div>
												</div>
											</div>
											<span className="shrink-0 font-mono text-[11px] text-slate-300">
												{task.status === 'running' ? (
													<span className="inline-flex items-center gap-1 text-cyan-300">
														<Loader2 className="h-3 w-3 animate-spin" />
														{task.progress}%
													</span>
												) : task.status === 'done' ? (
													<CheckCircle2 className="h-4 w-4 text-emerald-400" />
												) : (
													<AlertCircle className="h-4 w-4 text-rose-400" />
												)}
											</span>
										</div>

										{task.status === 'running' && (
											<div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
												<div
													className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-400 transition-all duration-300"
													style={{width: `${task.progress}%`}}
												/>
											</div>
										)}

										{task.error && <p className="mt-1.5 text-[11px] text-rose-300">{task.error}</p>}

										<div className="mt-2 flex flex-wrap items-center justify-between gap-2">
											<div className="flex items-center gap-2">
												{task.logs.length > 0 && (
													<button
														type="button"
														onClick={() => setExpandedLogId(isLogOpen ? null : task.id)}
														className="text-[11px] text-slate-400 hover:text-slate-200">
														{isLogOpen ? 'Ẩn log' : `Xem log (${task.logs.length})`}
													</button>
												)}
												{task.status === 'running' && (
													<button
														type="button"
														disabled={cancellingId === task.id}
														onClick={() => handleCancel(task.id)}
														className="inline-flex items-center gap-1 rounded bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-300 hover:bg-rose-500/25 disabled:opacity-50">
														<StopCircle className="h-3 w-3" />
														<span>Hủy</span>
													</button>
												)}
											</div>

											{task.href && task.status === 'done' && (
												<Link
													href={task.href}
													onClick={() => setOpen(false)}
													className="inline-flex items-center gap-1 font-semibold text-cyan-300 hover:underline">
													<span>Mở kết quả</span>
													<ArrowRight className="h-3 w-3" />
												</Link>
											)}
										</div>

										{isLogOpen && task.logs.length > 0 && (
											<pre className="mt-2 max-h-28 overflow-y-auto whitespace-pre-wrap rounded-lg bg-black/60 p-2 font-mono text-[10px] text-slate-300">
												{task.logs.slice(-15).join('\n')}
											</pre>
										)}
									</div>
								);
							})
						)}
					</div>
				</div>
			)}
		</div>
	);
}
