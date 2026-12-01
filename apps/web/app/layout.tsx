import {AlertTriangle, CheckCircle2, Cpu, Zap} from 'lucide-react';
import type {Metadata} from 'next';
import {Be_Vietnam_Pro} from 'next/font/google';
import {ensureDefaultChannel, readStudioSettings, schema} from '@viup/core';
import {ReloginButton} from '@/components/ReloginButton';
import {ActivityCenter} from '@/components/ActivityCenter';
import {Sidebar} from '@/components/Sidebar';
import {allAuthStatus} from '@/lib/auth';
import {getDb} from '@/lib/db';
import {agyUsage} from '@/lib/viup';
import './globals.css';

const fontSans = Be_Vietnam_Pro({
	subsets: ['vietnamese', 'latin'],
	weight: ['400', '500', '600', '700'],
	display: 'swap',
});

export const metadata: Metadata = {
	title: 'VIUP Studio — TikTok 9:16 Gen Z Creator Studio',
	description: 'Dark Creator Studio cho quy trình sản xuất video ngắn TikTok Gen Z bằng agy CLI, VieNeu-TTS & 2D SVG Rig.',
};

export const dynamic = 'force-dynamic';

export default async function RootLayout({children}: {children: React.ReactNode}) {
	const db = await getDb();
	await ensureDefaultChannel(db);
	const [channel] = await db.select().from(schema.channels).limit(1);
	const auth = await allAuthStatus();
	const usage = await agyUsage(db);
	const studio = readStudioSettings();
	const totalAgyCalls = usage.reduce((sum, u) => sum + Number(u.n), 0);
	const tiktokOk = auth.tiktok.ok;
	const youtubeOk = auth.youtube.ok;

	return (
		<html lang="vi" className="dark" suppressHydrationWarning>
			<body
				suppressHydrationWarning
				className={`${fontSans.className} min-h-screen bg-[#090b10] text-slate-100 antialiased`}>
				<div className="flex min-h-screen flex-col lg:flex-row">
					<Sidebar
						channelName={channel?.name ?? 'VIUP Studio'}
						agyModel={studio.agy.medium}
						ttsEngine={studio.tts.engine}
					/>

					<div className="flex min-w-0 flex-1 flex-col">
						<header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-[#090b10]/85 px-6 py-3 backdrop-blur-md">
							<div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
								<span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900/90 px-2.5 py-1">
									<Cpu className="h-3.5 w-3.5 text-cyan-400" />
									<span>Render:</span>
									<strong className="text-slate-200">
										{studio.render.hwaccel === 'cpu'
											? 'CPU x264'
											: studio.render.hwaccel === 'nvenc'
												? 'NVIDIA NVENC'
												: 'Auto (NVENC GPU)'}
									</strong>
								</span>
								<span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900/90 px-2.5 py-1">
									<Zap className="h-3.5 w-3.5 text-fuchsia-400" />
									<span>Hôm nay:</span>
									<strong className="text-slate-200">{totalAgyCalls} lượt agy</strong>
								</span>
								<ActivityCenter />
							</div>

							<div className="flex flex-wrap items-center gap-2">
								{tiktokOk ? (
									<span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
										<CheckCircle2 className="h-3.5 w-3.5" />
										<span>TikTok sẵn sàng</span>
									</span>
								) : (
									<div className="flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs text-amber-200">
										<AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
										<span>TikTok</span>
										<ReloginButton platform="tiktok" label="Kết nối" compact />
									</div>
								)}

								{youtubeOk ? (
									<span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
										<CheckCircle2 className="h-3.5 w-3.5" />
										<span>YouTube sẵn sàng</span>
									</span>
								) : (
									<div className="flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/90 px-3 py-1 text-xs text-slate-300">
										<span>YouTube</span>
										<ReloginButton platform="youtube" label="Kết nối" compact />
									</div>
								)}
							</div>
						</header>

						<main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
					</div>
				</div>
			</body>
		</html>
	);
}
