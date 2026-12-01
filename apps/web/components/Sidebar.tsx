'use client';

import {
	BarChart3,
	Clapperboard,
	FileText,
	Film,
	LayoutDashboard,
	Radar,
	ScrollText,
	Settings,
	Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';

const PRIMARY_NAV = [
	{href: '/', label: 'Tổng Quan Studio', icon: LayoutDashboard},
	{href: '/ideas', label: 'Radar Ý Tưởng', icon: Radar},
	{href: '/studio', label: 'Trạm Kịch Bản', icon: Clapperboard},
	{href: '/videos', label: 'Thư Viện Video', icon: Film},
	{href: '/settings', label: 'Cài Đặt Studio', icon: Settings},
];

const SECONDARY_NAV = [
	{href: '/stats', label: 'Thống Kê TikTok', icon: BarChart3},
	{href: '/logs', label: 'Nhật Ký Tiến Trình', icon: ScrollText},
];

export function Sidebar({
	channelName,
	agyModel,
	ttsEngine,
}: {
	channelName: string;
	agyModel: string;
	ttsEngine: string;
}) {
	const pathname = usePathname();
	const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));

	return (
		<aside className="flex w-full shrink-0 flex-col border-b border-slate-800/80 bg-[#0d111a]/95 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:border-r lg:border-b-0">
			<div className="flex items-center justify-between gap-3 border-b border-slate-800/80 px-5 py-4">
				<Link href="/" className="flex items-center gap-2.5">
					<div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-fuchsia-500 text-slate-950 shadow-lg shadow-cyan-500/20">
						<Sparkles className="h-5 w-5" />
					</div>
					<div>
						<div className="text-sm font-bold tracking-tight text-white">VIUP Studio</div>
						<div className="max-w-[140px] truncate text-[11px] text-slate-400">{channelName}</div>
					</div>
				</Link>
				<span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
					9:16
				</span>
			</div>

			<nav className="flex flex-1 flex-row gap-1 overflow-x-auto px-3 py-3 lg:flex-col lg:overflow-visible">
				<div className="hidden px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 lg:block">
					Quy Trình Sản Xuất
				</div>
				{PRIMARY_NAV.map((item) => {
					const Icon = item.icon;
					const active = isActive(item.href);
					return (
						<Link
							key={item.href}
							href={item.href}
							className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
								active
									? 'bg-gradient-to-r from-cyan-500/15 to-fuchsia-500/10 text-white ring-1 ring-cyan-400/35'
									: 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
							}`}>
							<Icon className={`h-4 w-4 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
							<span>{item.label}</span>
						</Link>
					);
				})}

				<div className="mt-4 hidden px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 lg:block">
					Theo Dõi
				</div>
				{SECONDARY_NAV.map((item) => {
					const Icon = item.icon;
					const active = isActive(item.href);
					return (
						<Link
							key={item.href}
							href={item.href}
							className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
								active
									? 'bg-slate-800/90 text-white ring-1 ring-slate-700'
									: 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
							}`}>
							<Icon className={`h-4 w-4 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
							<span>{item.label}</span>
						</Link>
					);
				})}
			</nav>

			<div className="hidden border-t border-slate-800/80 p-4 lg:block">
				<div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs">
					<div className="flex items-center justify-between text-slate-400">
						<span className="flex items-center gap-1.5">
							<FileText className="h-3.5 w-3.5 text-cyan-400" />
							<span>agy CLI</span>
						</span>
						<span className="max-w-[110px] truncate font-mono text-[11px] text-cyan-300">{agyModel}</span>
					</div>
					<div className="mt-1.5 flex items-center justify-between text-slate-400">
						<span>Giọng nói TTS</span>
						<span className="rounded bg-fuchsia-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-fuchsia-300">
							{ttsEngine}
						</span>
					</div>
				</div>
			</div>
		</aside>
	);
}
