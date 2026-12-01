'use client';

import {
	CheckCircle2,
	Download,
	ExternalLink,
	Eye,
	EyeOff,
	Film,
	Heart,
	Loader2,
	MessageCircle,
	Music2,
	Send,
	Share2,
	Smartphone,
	Trash2,
	Upload,
	Video,
} from 'lucide-react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useMemo, useState} from 'react';
import type {YoutubePrivacy} from '@viup/core';
import {deleteVideo, pushDraftsNow, togglePosted} from '@/app/actions';
import {ActionButton} from '@/components/ActionButton';
import {CopyButton} from '@/components/CopyButton';
import {PillarBadge} from '@/components/PillarBadge';
import type {VideoItem} from '@/lib/viup';

export function VideoLibraryClient({
	day,
	videos,
	initialFile,
	tiktokReady,
	youtubeReady,
	defaultYoutubePrivacy,
}: {
	day: string;
	videos: VideoItem[];
	initialFile?: string;
	tiktokReady: boolean;
	youtubeReady: boolean;
	defaultYoutubePrivacy: YoutubePrivacy;
}) {
	const router = useRouter();
	const [selectedFile, setSelectedFile] = useState<string>(() => {
		if (initialFile && videos.some((v) => v.file === initialFile)) return initialFile;
		return videos[0]?.file ?? '';
	});
	const [showSafeZone, setShowSafeZone] = useState(true);
	const [captionTab, setCaptionTab] = useState<'tiktok' | 'youtube' | 'script'>('tiktok');
	const [ytPrivacy, setYtPrivacy] = useState<YoutubePrivacy>(defaultYoutubePrivacy);
	const [uploadingTarget, setUploadingTarget] = useState<'tiktok' | 'youtube' | null>(null);
	const [uploadMsg, setUploadMsg] = useState<{ok: boolean; text: string} | null>(null);

	const activeVideo = useMemo(
		() => videos.find((v) => v.file === selectedFile) ?? videos[0] ?? null,
		[videos, selectedFile],
	);

	if (videos.length === 0) {
		return (
			<div className="rounded-2xl border border-dashed border-slate-800 bg-[#111520] p-12 text-center text-sm text-slate-400">
				Chưa có video nào trong ngày <span className="font-mono text-white">{day}</span>. Vào{' '}
				<strong className="text-cyan-300">Trạm Kịch Bản</strong> để render MP4!
			</div>
		);
	}

	const videoUrl = activeVideo ? `/api/video/${day}/${encodeURIComponent(activeVideo.file)}` : '';

	const handleSingleUpload = async (platform: 'tiktok' | 'youtube') => {
		if (!activeVideo) return;
		setUploadingTarget(platform);
		setUploadMsg(null);
		try {
			const res = await fetch('/api/videos/upload', {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({
					day,
					file: activeVideo.file,
					platform,
					privacy: platform === 'youtube' ? ytPrivacy : undefined,
				}),
			});
			const data = (await res.json()) as {ok?: boolean; error?: string};
			if (!res.ok || !data.ok) {
				setUploadMsg({ok: false, text: data.error ?? 'Không thể khởi tạo upload'});
				return;
			}
			setUploadMsg({
				ok: true,
				text:
					platform === 'youtube'
						? `Đang upload "${activeVideo.file}" lên YouTube Shorts (${ytPrivacy})... Xem tiến trình ở thanh trên!`
						: `Đang đẩy "${activeVideo.file}" vào hộp thư nháp TikTok... Xem tiến trình ở thanh trên!`,
			});
			setTimeout(() => router.refresh(), 2500);
		} catch (e) {
			setUploadMsg({ok: false, text: e instanceof Error ? e.message : 'Lỗi kết nối'});
		} finally {
			setUploadingTarget(null);
		}
	};

	const ytUpload = activeVideo?.uploads?.youtube;
	const ttUpload = activeVideo?.uploads?.tiktok;

	return (
		<div className="grid gap-6 lg:grid-cols-12">
			{/* Cột trái: Danh sách video + nút đẩy hàng loạt theo ngày */}
			<div className="space-y-4 lg:col-span-5">
				<div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-[#111520] p-4">
					<div>
						<div className="text-xs text-slate-400">Ngày sản xuất</div>
						<div className="font-mono text-sm font-bold text-white">
							{day} · {videos.length} video
						</div>
					</div>
					<div className="flex flex-wrap gap-2">
						{tiktokReady && (
							<ActionButton
								action={async () => {
									await pushDraftsNow(day, 'tiktok');
									router.refresh();
								}}
								label="Đẩy Nháp TikTok"
								busyLabel="Đang đẩy..."
								variant="primary"
								icon={<Upload className="h-3.5 w-3.5" />}
							/>
						)}
						{youtubeReady && (
							<ActionButton
								action={async () => {
									await pushDraftsNow(day, 'youtube');
									router.refresh();
								}}
								label="Up YouTube (Cả ngày)"
								busyLabel="Đang đẩy..."
								variant="secondary"
								icon={<Video className="h-3.5 w-3.5 text-rose-400" />}
							/>
						)}
					</div>
				</div>

				<div className="space-y-3">
					{videos.map((v) => {
						const active = activeVideo?.file === v.file;
						const tiktokDraft = v.uploads?.tiktok;
						const youtubeUploaded = v.uploads?.youtube;
						return (
							<button
								key={v.file}
								type="button"
								onClick={() => {
									setSelectedFile(v.file);
									setUploadMsg(null);
								}}
								className={`w-full rounded-2xl border p-4 text-left transition ${
									active
										? 'border-cyan-400/60 bg-cyan-500/10 ring-1 ring-cyan-400/30'
										: 'border-slate-800/90 bg-[#111520] hover:border-slate-700'
								}`}>
								<div className="flex flex-wrap items-center justify-between gap-2">
									<div className="flex items-center gap-2">
										<Film className={`h-4 w-4 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
										<span className="font-mono text-xs text-slate-300">{v.file}</span>
										{v.format && <PillarBadge pillar={v.format} />}
									</div>
									<span className="text-xs text-slate-500">{v.sizeMb.toFixed(1)} MB</span>
								</div>
								<div className="mt-2 line-clamp-2 text-sm font-bold text-white">
									{v.title || v.topic || v.name}
								</div>
								<div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
									{v.posted.tiktok && (
										<span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
											<CheckCircle2 className="h-3 w-3" />
											Đã đăng TikTok
										</span>
									)}
									{tiktokDraft?.id && (
										<span className="rounded-full border border-fuchsia-500/40 bg-fuchsia-500/10 px-2 py-0.5 text-fuchsia-300">
											Nháp TikTok
										</span>
									)}
									{youtubeUploaded?.id && (
										<span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-rose-200">
											<Video className="h-3 w-3" />
											Đã up YouTube
										</span>
									)}
									{v.posted.youtube && (
										<span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
											<CheckCircle2 className="h-3 w-3" />
											Đã đăng YouTube
										</span>
									)}
									{!v.posted.tiktok && !tiktokDraft?.id && !youtubeUploaded?.id && !v.posted.youtube && (
										<span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-slate-400">
											Chưa xuất bản
										</span>
									)}
								</div>
							</button>
						);
					})}
				</div>
			</div>

			{/* Cột phải: 9:16 Phone Preview + TikTok Safe-Zone Overlay + Actions */}
			{activeVideo && (
				<div className="space-y-4 lg:col-span-7">
					<div className="rounded-2xl border border-slate-800 bg-[#111520] p-5">
						<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
							<div className="flex items-center gap-2">
								<Smartphone className="h-4 w-4 text-cyan-400" />
								<h2 className="text-sm font-bold text-white">Xem trước khung dọc 9:16</h2>
							</div>
							<button
								type="button"
								onClick={() => setShowSafeZone((v) => !v)}
								className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
									showSafeZone
										? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
										: 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
								}`}>
								{showSafeZone ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
								<span>{showSafeZone ? 'Đang bật TikTok Safe-Zone' : 'Bật TikTok Safe-Zone Overlay'}</span>
							</button>
						</div>

						<div className="grid gap-6 md:grid-cols-12">
							{/* Khung điện thoại 9:16 */}
							<div className="md:col-span-6">
								<div className="relative mx-auto aspect-[9/16] w-full max-w-[310px] overflow-hidden rounded-[28px] border-4 border-slate-800 bg-black shadow-2xl">
									<video
										key={videoUrl}
										src={videoUrl}
										controls
										playsInline
										loop
										className="h-full w-full object-cover"
									/>

									{showSafeZone && (
										<div className="pointer-events-none absolute inset-0 flex flex-col justify-between text-[10px] text-white/90">
											<div className="border-b border-dashed border-rose-400/70 bg-rose-500/15 px-3 pb-2 pt-3 text-center">
												<div className="flex items-center justify-center gap-4 font-semibold text-white/85">
													<span className="opacity-60">Đang Follow</span>
													<span className="border-b-2 border-white pb-0.5">Dành cho bạn</span>
												</div>
												<div className="mt-1 text-[9px] text-rose-200">Vùng UI Top TikTok (Tránh đặt chữ)</div>
											</div>

											<div className="relative flex-1">
												<div className="absolute inset-y-2 left-2 right-14 rounded-lg border border-dashed border-emerald-400/60">
													<span className="rounded-br bg-emerald-500/80 px-1.5 py-0.5 text-[9px] font-bold text-slate-950">
														SAFE ZONE
													</span>
												</div>

												<div className="absolute bottom-3 right-2 flex w-10 flex-col items-center gap-3 rounded-xl border border-dashed border-rose-400/60 bg-rose-500/15 py-2.5">
													<div className="h-7 w-7 rounded-full border border-white bg-slate-700" />
													<div className="flex flex-col items-center gap-0.5">
														<Heart className="h-4 w-4 text-rose-300" />
														<span className="text-[8px]">12.4K</span>
													</div>
													<div className="flex flex-col items-center gap-0.5">
														<MessageCircle className="h-4 w-4 text-white" />
														<span className="text-[8px]">342</span>
													</div>
													<div className="flex flex-col items-center gap-0.5">
														<Share2 className="h-4 w-4 text-white" />
														<span className="text-[8px]">819</span>
													</div>
												</div>
											</div>

											<div className="border-t border-dashed border-rose-400/70 bg-rose-500/20 px-3 pb-4 pt-2.5">
												<div className="font-bold">@viup.studio</div>
												<div className="mt-0.5 line-clamp-2 text-[9px] text-white/80">
													{activeVideo.caption || activeVideo.title}
												</div>
												<div className="mt-1 flex items-center gap-1 text-[9px] text-rose-200">
													<Music2 className="h-3 w-3" />
													<span>Vùng Caption & Phụ đề không được đè xuống đây</span>
												</div>
											</div>
										</div>
									)}
								</div>
							</div>

							{/* Thông tin Caption TikTok / YouTube + Nút Upload */}
							<div className="flex flex-col justify-between space-y-4 md:col-span-6">
								<div className="space-y-3">
									<h3 className="text-base font-bold text-white">
										{activeVideo.title || activeVideo.topic || activeVideo.name}
									</h3>

									{/* Tabs Caption TikTok / YouTube / Lời thoại */}
									<div className="flex gap-1.5 rounded-xl border border-slate-800 bg-slate-950/70 p-1 text-xs">
										<button
											type="button"
											onClick={() => setCaptionTab('tiktok')}
											className={`flex-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
												captionTab === 'tiktok' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-white'
											}`}>
											TikTok
										</button>
										<button
											type="button"
											onClick={() => setCaptionTab('youtube')}
											className={`flex-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
												captionTab === 'youtube' ? 'bg-rose-500/20 text-rose-200' : 'text-slate-400 hover:text-white'
											}`}>
											YouTube Shorts
										</button>
										<button
											type="button"
											onClick={() => setCaptionTab('script')}
											className={`flex-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
												captionTab === 'script' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
											}`}>
											Lời thoại
										</button>
									</div>

									{captionTab === 'tiktok' && (
										<div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
											<div className="mb-1.5 flex items-center justify-between">
												<span className="text-xs font-semibold text-slate-400">Caption & Hashtag TikTok</span>
												<CopyButton text={activeVideo.caption || activeVideo.title} label="Copy Caption" />
											</div>
											<p className="max-h-40 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
												{activeVideo.caption || 'Chưa có caption.'}
											</p>
										</div>
									)}

									{captionTab === 'youtube' && (
										<div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
											<div>
												<div className="mb-1 flex items-center justify-between">
													<span className="text-[11px] font-semibold text-slate-400">Tiêu đề YouTube Shorts</span>
													<CopyButton text={activeVideo.youtubeTitle} label="Copy Tiêu đề" />
												</div>
												<p className="text-xs font-semibold text-white">{activeVideo.youtubeTitle}</p>
											</div>
											<div className="border-t border-slate-800 pt-2">
												<div className="mb-1 flex items-center justify-between">
													<span className="text-[11px] font-semibold text-slate-400">Mô tả YouTube Shorts</span>
													<CopyButton text={activeVideo.youtubeDescription} label="Copy Mô tả" />
												</div>
												<p className="max-h-28 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-300">
													{activeVideo.youtubeDescription}
												</p>
											</div>
										</div>
									)}

									{captionTab === 'script' && (
										<div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
											<div className="mb-1.5 flex items-center justify-between">
												<span className="text-xs font-semibold text-slate-400">Lời Thoại Đầy Đủ</span>
												<CopyButton text={activeVideo.script} label="Copy Kịch Bản" />
											</div>
											<p className="max-h-40 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-300">
												{activeVideo.script || 'Chưa có dữ liệu lời thoại.'}
											</p>
										</div>
									)}

									{/* Trạng thái & nút Upload YouTube Shorts / TikTok cho video này */}
									<div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs">
										<div className="font-semibold text-slate-200">Xuất bản video này</div>

										<div className="flex flex-wrap items-center gap-2">
											<select
												value={ytPrivacy}
												onChange={(e) => setYtPrivacy(e.target.value as YoutubePrivacy)}
												className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white">
												<option value="private">YouTube: Riêng tư</option>
												<option value="unlisted">YouTube: Không công khai</option>
												<option value="public">YouTube: Công khai</option>
											</select>

											{youtubeReady ? (
												<button
													type="button"
													disabled={uploadingTarget !== null}
													onClick={() => handleSingleUpload('youtube')}
													className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/30 disabled:opacity-50">
													{uploadingTarget === 'youtube' ? (
														<Loader2 className="h-3.5 w-3.5 animate-spin" />
													) : (
														<Video className="h-3.5 w-3.5" />
													)}
													<span>{ytUpload?.id ? 'Up lại YouTube Shorts' : 'Up YouTube Shorts'}</span>
												</button>
											) : (
												<Link
													href="/settings#youtube-auth"
													className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white">
													<Video className="h-3.5 w-3.5 text-rose-400" />
													<span>Kết nối YouTube để upload →</span>
												</Link>
											)}

											{tiktokReady && (
												<button
													type="button"
													disabled={uploadingTarget !== null}
													onClick={() => handleSingleUpload('tiktok')}
													className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-50">
													{uploadingTarget === 'tiktok' ? (
														<Loader2 className="h-3.5 w-3.5 animate-spin" />
													) : (
														<Upload className="h-3.5 w-3.5" />
													)}
													<span>{ttUpload?.id ? 'Đẩy lại nháp TikTok' : 'Đẩy nháp TikTok'}</span>
												</button>
											)}
										</div>

										{ytUpload?.id && (
											<div className="flex flex-wrap items-center gap-3 text-[11px] text-emerald-300">
												<span>✓ YouTube đã lên ({ytUpload.id})</span>
												{ytUpload.url && (
													<a
														href={ytUpload.url}
														target="_blank"
														rel="noreferrer"
														className="inline-flex items-center gap-1 text-cyan-300 underline">
														<span>Xem Short</span>
														<ExternalLink className="h-3 w-3" />
													</a>
												)}
												<a
													href={`https://studio.youtube.com/video/${ytUpload.id}/edit`}
													target="_blank"
													rel="noreferrer"
													className="inline-flex items-center gap-1 text-rose-300 underline">
													<span>Mở YT Studio</span>
													<ExternalLink className="h-3 w-3" />
												</a>
											</div>
										)}
										{ytUpload?.error && <p className="text-[11px] text-rose-400">Lỗi YouTube: {ytUpload.error}</p>}
										{ttUpload?.error && <p className="text-[11px] text-rose-400">Lỗi TikTok: {ttUpload.error}</p>}
										{uploadMsg && (
											<p className={`text-[11px] ${uploadMsg.ok ? 'text-cyan-300' : 'text-rose-400'}`}>
												{uploadMsg.text}
											</p>
										)}
									</div>
								</div>

								<div className="flex flex-wrap gap-2 border-t border-slate-800 pt-3">
									<ActionButton
										action={async () => {
											await togglePosted(day, activeVideo.file, 'tiktok');
											router.refresh();
										}}
										label={activeVideo.posted.tiktok ? 'Bỏ Đã đăng TikTok' : 'Đã đăng TikTok'}
										variant={activeVideo.posted.tiktok ? 'secondary' : 'primary'}
										icon={<Send className="h-3.5 w-3.5" />}
									/>
									<ActionButton
										action={async () => {
											await togglePosted(day, activeVideo.file, 'youtube');
											router.refresh();
										}}
										label={activeVideo.posted.youtube ? 'Bỏ Đã đăng YT' : 'Đã đăng YouTube'}
										variant="secondary"
										icon={<Video className="h-3.5 w-3.5 text-rose-400" />}
									/>
									<a
										href={videoUrl}
										download={activeVideo.file}
										className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700">
										<Download className="h-3.5 w-3.5" />
										<span>Tải MP4</span>
									</a>
									<ActionButton
										action={async () => {
											await deleteVideo(day, activeVideo.file);
											router.refresh();
										}}
										label="Xóa"
										variant="danger"
										confirmText={`Xóa vĩnh viễn video ${activeVideo.file}?`}
										icon={<Trash2 className="h-3.5 w-3.5" />}
									/>
								</div>
							</div>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
