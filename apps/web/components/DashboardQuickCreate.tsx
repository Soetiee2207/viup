'use client';

import {ArrowRight, Loader2, Sparkles, Wand2} from 'lucide-react';
import {useRouter} from 'next/navigation';
import {useState} from 'react';
import {PILLARS} from '@/lib/pillars';

export function DashboardQuickCreate() {
	const router = useRouter();
	const [topic, setTopic] = useState('');
	const [format, setFormat] = useState<string>('weird-mystery');
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');

	const handleQuickCreate = async (e: React.FormEvent) => {
		e.preventDefault();
		const trimmed = topic.trim();
		if (!trimmed) return;
		setBusy(true);
		setError('');
		try {
			const isUrl = /^https?:\/\//i.test(trimmed);
			const res = await fetch('/api/ideas/create-script', {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify(isUrl ? {sourceUrl: trimmed, format} : {topic: trimmed, format}),
			});
			const data = await res.json();
			if (!res.ok || !data.ok) {
				setError(data.error ?? 'Không thể khởi tạo kịch bản.');
				return;
			}
			router.push(`/studio/${data.scriptId}`);
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Lỗi kết nối.');
		} finally {
			setBusy(false);
		}
	};

	return (
		<section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-[#131926] via-[#101521] to-[#161124] p-6 shadow-xl">
			<div className="mb-4 flex flex-wrap items-center justify-between gap-2">
				<div>
					<div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
						<Sparkles className="h-3 w-3" />
						<span>Tạo nhanh bằng agy CLI + VieNeu-TTS</span>
					</div>
					<h1 className="mt-2 text-xl font-bold text-white sm:text-2xl">
						Biến chủ đề lạ hoặc link bài viết thành kịch bản TikTok 9:16
					</h1>
					<p className="mt-1 text-sm text-slate-400">
						Nhập một chủ đề Gen Z tò mò hoặc dán URL (Wikipedia, Reddit, báo...), Studio sẽ viết kịch bản VideoSpec v2 ngay lập tức.
					</p>
				</div>
			</div>

			<form onSubmit={handleQuickCreate} className="flex flex-col gap-3 sm:flex-row">
				<input
					type="text"
					value={topic}
					onChange={(e) => setTopic(e.target.value)}
					placeholder="Ví dụ: Vì sao bước qua cửa là não quên sạch — hoặc dán link bài viết..."
					className="flex-1 rounded-xl border border-slate-700/90 bg-slate-950/70 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
				/>
				<select
					value={format}
					onChange={(e) => setFormat(e.target.value)}
					className="rounded-xl border border-slate-700/90 bg-slate-950/70 px-3 py-3 text-sm text-slate-200 focus:border-cyan-400 focus:outline-none">
					{PILLARS.map((p) => (
						<option key={p.id} value={p.id}>
							{p.label}
						</option>
					))}
				</select>
				<button
					type="submit"
					disabled={busy || !topic.trim()}
					className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-5 py-3 text-sm font-bold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
					{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
					<span>{busy ? 'Đang viết kịch bản...' : 'Lên Kịch Bản Ngay'}</span>
					{!busy && <ArrowRight className="h-4 w-4" />}
				</button>
			</form>
			{error && <p className="mt-3 text-xs font-medium text-rose-400">{error}</p>}
		</section>
	);
}
