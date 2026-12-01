import {ScrollText} from 'lucide-react';
import Link from 'next/link';
import {listLogs, localDate, readLog} from '@/lib/viup';

export const dynamic = 'force-dynamic';

export default async function LogsPage({searchParams}: {searchParams: Promise<{day?: string}>}) {
	const logs = listLogs();
	const {day: picked} = await searchParams;
	const day = picked ?? logs[0] ?? localDate();
	const text = readLog(day, 400);

	return (
		<div className="space-y-5">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<h1 className="flex items-center gap-2 text-2xl font-bold text-white">
					<ScrollText className="h-6 w-6 text-cyan-400" />
					<span>Nhật Ký Tiến Trình</span>
				</h1>

				<div className="flex flex-wrap gap-1.5">
					{logs.slice(0, 10).map((d) => (
						<Link
							key={d}
							href={`/logs?day=${d}`}
							className={`rounded-lg border px-2.5 py-1 font-mono text-xs transition ${
								d === day
									? 'border-cyan-400/50 bg-cyan-500/20 font-semibold text-cyan-200'
									: 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
							}`}>
							{d.slice(5)}
						</Link>
					))}
				</div>
			</div>

			<div className="rounded-2xl border border-slate-800 bg-[#0d111a] p-4">
				<pre className="max-h-[640px] overflow-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-300">
					{text || 'Chưa có nhật ký cho ngày này.'}
				</pre>
			</div>
		</div>
	);
}
