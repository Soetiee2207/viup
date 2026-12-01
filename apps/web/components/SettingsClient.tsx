'use client';

import {
	CheckCircle2,
	Cpu,
	KeyRound,
	Loader2,
	Mic,
	RefreshCw,
	Save,
	Settings,
	Sparkles,
	Upload,
	Volume2,
	Zap,
} from 'lucide-react';
import {useRouter} from 'next/navigation';
import {useState} from 'react';
import type {PublishSettings, StudioSettings, YoutubePrivacy} from '@viup/core';
import {CopyButton} from '@/components/CopyButton';
import {ReloginButton} from '@/components/ReloginButton';
import {PILLARS} from '@/lib/pillars';

export function SettingsClient({
	initialStudio,
	initialChannel,
	initialPublish,
	models,
	vieneuVoices,
	edgeVoices,
	initialSamples,
	tiktokStatus,
	initialTiktokClient,
	youtubeStatus,
	initialYoutubeClient,
}: {
	initialStudio: StudioSettings;
	initialChannel: {name: string; videosPerDay: number; formats: Record<string, number>};
	initialPublish: PublishSettings;
	models: {id: string; label: string}[];
	vieneuVoices: {id: string; label: string}[];
	edgeVoices: {id: string; label: string}[];
	initialSamples: {name: string; path: string}[];
	tiktokStatus: {ok: boolean; message: string; expiresAt?: number};
	initialTiktokClient: {hasClientConfig: boolean; clientKeyMasked: string};
	youtubeStatus: {ok: boolean; message: string; expiresAt?: number};
	initialYoutubeClient: {hasClientConfig: boolean; clientIdMasked: string};
}) {
	const router = useRouter();
	const [studio, setStudio] = useState<StudioSettings>(initialStudio);
	const [modelsList, setModelsList] = useState(models);
	const [refreshingModels, setRefreshingModels] = useState(false);
	const [channelName, setChannelName] = useState(initialChannel.name);
	const [videosPerDay, setVideosPerDay] = useState(initialChannel.videosPerDay);
	const [weights, setWeights] = useState<Record<string, number>>(() => {
		const map: Record<string, number> = {};
		for (const p of PILLARS) {
			map[p.id] = Math.round((initialChannel.formats[p.id] ?? 0.25) * 100);
		}
		return map;
	});
	const [publish, setPublish] = useState<PublishSettings>(initialPublish);
	const [samples, setSamples] = useState(initialSamples);

	const [tiktokClientInfo, setTiktokClientInfo] = useState(initialTiktokClient);
	const [clientKeyInput, setClientKeyInput] = useState('');
	const [clientSecretInput, setClientSecretInput] = useState('');
	const [savingClient, setSavingClient] = useState(false);
	const [clientMsg, setClientMsg] = useState('');

	const [youtubeClientInfo, setYoutubeClientInfo] = useState(initialYoutubeClient);
	const [ytClientIdInput, setYtClientIdInput] = useState('');
	const [ytClientSecretInput, setYtClientSecretInput] = useState('');
	const [ytJsonFile, setYtJsonFile] = useState<File | null>(null);
	const [savingYtClient, setSavingYtClient] = useState(false);
	const [ytClientMsg, setYtClientMsg] = useState('');

	const [saving, setSaving] = useState(false);
	const [saveMsg, setSaveMsg] = useState('');

	const [agyTesting, setAgyTesting] = useState(false);
	const [agyResult, setAgyResult] = useState<{ok: boolean; text: string} | null>(null);

	const [uploadFile, setUploadFile] = useState<File | null>(null);
	const [uploadTranscript, setUploadTranscript] = useState('');
	const [uploading, setUploading] = useState(false);
	const [uploadMsg, setUploadMsg] = useState('');

	const [ttsTesting, setTtsTesting] = useState(false);
	const [ttsAudioUrl, setTtsAudioUrl] = useState('');
	const [ttsError, setTtsError] = useState('');

	const voiceOptions = studio.tts.engine === 'edge' ? edgeVoices : vieneuVoices;

	const handleSave = async () => {
		setSaving(true);
		setSaveMsg('');
		try {
			const res = await fetch('/api/settings', {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({
					action: 'save',
					studio,
					channel: {name: channelName, videosPerDay, formats: weights},
					publish,
				}),
			});
			const data = await res.json();
			if (!res.ok || !data.ok) {
				setSaveMsg(data.error ?? 'Lỗi khi lưu cài đặt.');
				return;
			}
			setSaveMsg('Đã lưu cấu hình Studio!');
			router.refresh();
		} finally {
			setSaving(false);
		}
	};

	const handleTestAgy = async () => {
		setAgyTesting(true);
		setAgyResult(null);
		try {
			const res = await fetch('/api/settings', {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({action: 'test-agy', model: studio.agy.medium}),
			});
			const data = await res.json();
			if (!res.ok || !data.ok) {
				setAgyResult({ok: false, text: data.error ?? 'Test agy CLI thất bại.'});
				return;
			}
			setAgyResult({
				ok: true,
				text: `${data.latencyMs}ms · "${data.out?.reply ?? 'OK'}"`,
			});
		} catch (err) {
			setAgyResult({ok: false, text: err instanceof Error ? err.message : 'Lỗi kết nối.'});
		} finally {
			setAgyTesting(false);
		}
	};

	const handleUploadVoice = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!uploadFile) return;
		setUploading(true);
		setUploadMsg('');
		try {
			const form = new FormData();
			form.append('file', uploadFile);
			form.append('transcript', uploadTranscript);
			const res = await fetch('/api/settings', {method: 'POST', body: form});
			const data = await res.json();
			if (!res.ok || !data.ok) {
				setUploadMsg(data.error ?? 'Upload thất bại.');
				return;
			}
			setSamples((prev) => {
				const filtered = prev.filter((s) => s.name !== data.name);
				return [...filtered, {name: data.name, path: data.path}].sort((a, b) => a.name.localeCompare(b.name));
			});
			setStudio((p) => ({...p, tts: {...p.tts, refAudio: data.path}}));
			setUploadFile(null);
			setUploadTranscript('');
			setUploadMsg(`Đã tải lên ${data.name} và chọn làm giọng clone mặc định!`);
		} finally {
			setUploading(false);
		}
	};

	const handleTestTts = async () => {
		setTtsTesting(true);
		setTtsError('');
		try {
			const res = await fetch('/api/tts/preview', {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({
					text: 'Chào bạn, đây là giọng nói thử nghiệm từ Viup Studio trên GPU NVIDIA!',
					engine: studio.tts.engine,
					voice: studio.tts.voice,
					refAudio: studio.tts.refAudio,
					device: studio.tts.device,
				}),
			});
			const data = await res.json();
			if (!res.ok || !data.ok) {
				setTtsError(data.error ?? 'Không thể tổng hợp giọng nói.');
				return;
			}
			setTtsAudioUrl(data.url);
		} catch (err) {
			setTtsError(err instanceof Error ? err.message : 'Lỗi kết nối.');
		} finally {
			setTtsTesting(false);
		}
	};

	const handleRefreshModels = async () => {
		setRefreshingModels(true);
		try {
			const res = await fetch('/api/settings', {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({action: 'refresh-models'}),
			});
			const data = (await res.json()) as {ok?: boolean; models?: {id: string; label: string}[]};
			if (res.ok && data.ok && data.models) {
				const merged = [...data.models];
				const seen = new Set(merged.map((m) => m.id));
				for (const savedId of [studio.agy.high, studio.agy.medium, studio.agy.low]) {
					if (savedId && !seen.has(savedId)) {
						seen.add(savedId);
						merged.unshift({id: savedId, label: `${savedId} (đang lưu)`});
					}
				}
				setModelsList(merged);
			}
		} finally {
			setRefreshingModels(false);
		}
	};

	const handleSaveTikTokClient = async (e: React.FormEvent) => {
		e.preventDefault();
		setSavingClient(true);
		setClientMsg('');
		try {
			const res = await fetch('/api/auth/tiktok', {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({
					action: 'save-client',
					clientKey: clientKeyInput,
					clientSecret: clientSecretInput,
				}),
			});
			const data = (await res.json()) as {
				ok?: boolean;
				error?: string;
				hasClientConfig?: boolean;
				clientKeyMasked?: string;
			};
			if (!res.ok || !data.ok) {
				setClientMsg(data.error ?? 'Không lưu được cấu hình TikTok');
				return;
			}
			setTiktokClientInfo({
				hasClientConfig: Boolean(data.hasClientConfig),
				clientKeyMasked: data.clientKeyMasked ?? '',
			});
			setClientKeyInput('');
			setClientSecretInput('');
			setClientMsg('Đã lưu secrets/tiktok_client.json! Giờ bạn có thể bấm Kết nối TikTok.');
		} finally {
			setSavingClient(false);
		}
	};

	const handleSaveYoutubeClient = async (e: React.FormEvent) => {
		e.preventDefault();
		setSavingYtClient(true);
		setYtClientMsg('');
		try {
			const payload = ytJsonFile
				? {action: 'save-client', rawJson: await ytJsonFile.text()}
				: {action: 'save-client', clientId: ytClientIdInput, clientSecret: ytClientSecretInput};
			const res = await fetch('/api/auth/youtube', {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify(payload),
			});
			const data = (await res.json()) as {
				ok?: boolean;
				error?: string;
				hasClientConfig?: boolean;
				clientIdMasked?: string;
			};
			if (!res.ok || !data.ok) {
				setYtClientMsg(data.error ?? 'Không lưu được cấu hình Google OAuth');
				return;
			}
			setYoutubeClientInfo({
				hasClientConfig: Boolean(data.hasClientConfig),
				clientIdMasked: data.clientIdMasked ?? '',
			});
			setYtJsonFile(null);
			setYtClientIdInput('');
			setYtClientSecretInput('');
			setYtClientMsg('Đã lưu secrets/youtube_client.json! Giờ bạn có thể bấm Kết nối YouTube.');
		} finally {
			setSavingYtClient(false);
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h1 className="flex items-center gap-2 text-2xl font-bold text-white">
						<Settings className="h-6 w-6 text-cyan-400" />
						<span>Cài Đặt Studio & Kiểm Tra Hệ Thống</span>
					</h1>
					<p className="mt-1 text-sm text-slate-400">
						Chọn model agy CLI, cấu hình giọng lồng tiếng GPU CUDA, phần cứng render NVENC và kết nối TikTok.
					</p>
				</div>
				<div className="flex items-center gap-3">
					{saveMsg && <span className="text-xs font-medium text-emerald-300">{saveMsg}</span>}
					<button
						type="button"
						disabled={saving}
						onClick={handleSave}
						className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-110 disabled:opacity-50">
						{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
						<span>Lưu Cài Đặt</span>
					</button>
				</div>
			</div>

			<div className="grid gap-6 lg:grid-cols-2">
				{/* 1. agy CLI Model */}
				<section className="rounded-2xl border border-slate-800 bg-[#111520] p-5 space-y-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h2 className="flex items-center gap-2 text-base font-bold text-white">
							<Zap className="h-4 w-4 text-fuchsia-400" />
							<span>Model AI (agy CLI — Không dùng API Key)</span>
						</h2>
						<div className="flex items-center gap-2">
							<button
								type="button"
								disabled={refreshingModels}
								onClick={handleRefreshModels}
								className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50">
								<RefreshCw className={`h-3.5 w-3.5 ${refreshingModels ? 'animate-spin' : ''}`} />
								<span>Làm mới</span>
							</button>
							<button
								type="button"
								disabled={agyTesting}
								onClick={handleTestAgy}
								className="inline-flex items-center gap-1.5 rounded-lg border border-fuchsia-500/40 bg-fuchsia-500/15 px-3 py-1.5 text-xs font-semibold text-fuchsia-200 hover:bg-fuchsia-500/25 disabled:opacity-50">
								{agyTesting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
								<span>{agyTesting ? 'Đang test...' : 'Test agy CLI'}</span>
							</button>
						</div>
					</div>

					<div className="space-y-3">
						{(['high', 'medium', 'low'] as const).map((tier) => (
							<div key={tier}>
								<label className="mb-1 block text-xs font-medium text-slate-400">
									{tier === 'high'
										? 'Tier High (Biên kịch & Chấm QA)'
										: tier === 'medium'
											? 'Tier Medium (Tìm góc & Phân tích Trend)'
											: 'Tier Low (Tác vụ nhẹ / Viết lại nhanh)'}
								</label>
								<select
									value={studio.agy[tier]}
									onChange={(e) => setStudio((p) => ({...p, agy: {...p.agy, [tier]: e.target.value}}))}
									className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white">
									{modelsList.map((m) => (
										<option key={m.id} value={m.id}>
											{m.id} — {m.label}
										</option>
									))}
								</select>
							</div>
						))}
					</div>

					{agyResult && (
						<div
							className={`rounded-xl border px-3.5 py-2.5 text-xs ${
								agyResult.ok
									? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
									: 'border-rose-500/35 bg-rose-500/10 text-rose-200'
							}`}>
							{agyResult.text}
						</div>
					)}
				</section>

				{/* 2. TTS & Voice Clone */}
				<section className="rounded-2xl border border-slate-800 bg-[#111520] p-5 space-y-4">
					<div className="flex items-center justify-between">
						<h2 className="flex items-center gap-2 text-base font-bold text-white">
							<Mic className="h-4 w-4 text-cyan-400" />
							<span>Giọng Lồng Tiếng TTS & Clone</span>
						</h2>
						<button
							type="button"
							disabled={ttsTesting}
							onClick={handleTestTts}
							className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50">
							{ttsTesting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Volume2 className="h-3.5 w-3.5" />}
							<span>{ttsTesting ? 'Đang tạo...' : 'Nghe thử giọng mẫu'}</span>
						</button>
					</div>

					<div className="grid gap-3 sm:grid-cols-3">
						<div>
							<label className="mb-1 block text-xs text-slate-400">Engine mặc định</label>
							<select
								value={studio.tts.engine}
								onChange={(e) => {
									const engine = e.target.value as 'vieneu' | 'f5' | 'edge';
									const voice = engine === 'edge' ? edgeVoices[0].id : vieneuVoices[0].id;
									setStudio((p) => ({...p, tts: {...p.tts, engine, voice}}));
								}}
								className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white">
								<option value="vieneu">VieNeu-TTS</option>
								<option value="f5">F5-TTS VN</option>
								<option value="edge">Edge-TTS</option>
							</select>
						</div>

						<div>
							<label className="mb-1 block text-xs text-slate-400">Giọng mặc định</label>
							<select
								value={studio.tts.voice}
								onChange={(e) => setStudio((p) => ({...p, tts: {...p.tts, voice: e.target.value}}))}
								className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white">
								{voiceOptions.map((v) => (
									<option key={v.id} value={v.id}>
										{v.label}
									</option>
								))}
							</select>
						</div>

						<div>
							<label className="mb-1 block text-xs text-slate-400">Thiết bị chạy</label>
							<select
								value={studio.tts.device}
								onChange={(e) =>
									setStudio((p) => ({...p, tts: {...p.tts, device: e.target.value as 'auto' | 'cuda' | 'cpu'}}))
								}
								className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white">
								<option value="auto">Auto (Ưu tiên GPU CUDA)</option>
								<option value="cuda">CUDA GPU NVIDIA</option>
								<option value="cpu">CPU</option>
							</select>
						</div>
					</div>

					<div>
						<label className="mb-1 block text-xs text-slate-400">Sample Clone đã tải lên (`assets/voices/`)</label>
						<select
							value={studio.tts.refAudio ?? ''}
							onChange={(e) => setStudio((p) => ({...p, tts: {...p.tts, refAudio: e.target.value}}))}
							className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white">
							<option value="">Không dùng voice clone (dùng preset)</option>
							{samples.map((s) => (
								<option key={s.name} value={s.path}>
									{s.name}
								</option>
							))}
						</select>
					</div>

					{ttsError && <p className="text-xs text-rose-400">{ttsError}</p>}
					{ttsAudioUrl && <audio key={ttsAudioUrl} controls autoPlay src={ttsAudioUrl} className="w-full" />}

					<form onSubmit={handleUploadVoice} className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
						<div className="text-xs font-semibold text-slate-300">Tải lên mẫu giọng clone mới (.wav / .mp3, 5–15 giây)</div>
						<input
							type="file"
							accept=".wav,.mp3,.m4a,.ogg"
							onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
							className="block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-700"
						/>
						<input
							type="text"
							value={uploadTranscript}
							onChange={(e) => setUploadTranscript(e.target.value)}
							placeholder="Nội dung chính xác của đoạn âm thanh mẫu (khuyên nhập để clone chuẩn hơn)..."
							className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
						/>
						<button
							type="submit"
							disabled={uploading || !uploadFile}
							className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50">
							{uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
							<span>Tải lên mẫu giọng</span>
						</button>
						{uploadMsg && <p className="text-xs text-emerald-300">{uploadMsg}</p>}
					</form>
				</section>

				{/* 3. Render & TikTok OAuth */}
				<section id="tiktok-auth" className="rounded-2xl border border-slate-800 bg-[#111520] p-5 space-y-4">
					<h2 className="flex items-center gap-2 text-base font-bold text-white">
						<Cpu className="h-4 w-4 text-emerald-400" />
						<span>Phần Cứng Render & TikTok OAuth</span>
					</h2>

					<div>
						<label className="mb-1 block text-xs text-slate-400">Encoder Video MP4 (FFmpeg)</label>
						<select
							value={studio.render.hwaccel}
							onChange={(e) =>
								setStudio((p) => ({...p, render: {hwaccel: e.target.value as 'auto' | 'nvenc' | 'cpu'}}))
							}
							className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white">
							<option value="auto">Auto (Tự chọn NVENC nếu có GPU)</option>
							<option value="nvenc">NVIDIA NVENC (h264_nvenc — Khuyên dùng cho RTX 4050)</option>
							<option value="cpu">CPU libx264</option>
						</select>
					</div>

					<div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
						<div className="flex flex-wrap items-start justify-between gap-3">
							<div>
								<div className="text-xs font-semibold text-white">Kết nối TikTok Content Posting API</div>
								<div className="mt-0.5 text-xs">
									{tiktokStatus.ok ? (
										<span className="inline-flex items-center gap-1 text-emerald-300">
											<CheckCircle2 className="h-3.5 w-3.5" /> {tiktokStatus.message}
										</span>
									) : (
										<span className="text-amber-300">{tiktokStatus.message}</span>
									)}
								</div>
								{tiktokClientInfo.hasClientConfig && (
									<div className="mt-1 font-mono text-[11px] text-slate-400">
										Client Key: {tiktokClientInfo.clientKeyMasked}
									</div>
								)}
							</div>
							<ReloginButton
								platform="tiktok"
								label={tiktokStatus.ok ? 'Đăng nhập lại TikTok' : 'Kết nối TikTok'}
							/>
						</div>

						<div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-900/60 px-2.5 py-1.5 text-[11px] text-slate-400">
							<span>
								Redirect URI: <code className="text-cyan-300">http://localhost:8723/callback/</code>
							</span>
							<CopyButton text="http://localhost:8723/callback/" label="Copy URI" />
						</div>

						<form onSubmit={handleSaveTikTokClient} className="space-y-2 border-t border-slate-800/80 pt-3">
							<div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
								<KeyRound className="h-3.5 w-3.5 text-amber-400" />
								<span>
									{tiktokClientInfo.hasClientConfig
										? 'Cập nhật TikTok Client Key / Secret (nếu muốn đổi)'
										: 'Bước 1: Nhập Client Key & Client Secret (secrets/tiktok_client.json)'}
								</span>
							</div>
							<div className="grid gap-2 sm:grid-cols-2">
								<input
									type="text"
									value={clientKeyInput}
									onChange={(e) => setClientKeyInput(e.target.value)}
									placeholder="Client Key (TikTok Developer)"
									className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
								/>
								<input
									type="password"
									value={clientSecretInput}
									onChange={(e) => setClientSecretInput(e.target.value)}
									placeholder="Client Secret"
									className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
								/>
							</div>
							<button
								type="submit"
								disabled={savingClient || !clientKeyInput.trim() || !clientSecretInput.trim()}
								className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50">
								{savingClient ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
								<span>Lưu Client Key/Secret</span>
							</button>
							{clientMsg && <p className="text-xs text-emerald-300">{clientMsg}</p>}
						</form>
					</div>

					<label className="flex items-center gap-2.5 text-xs text-slate-300">
						<input
							type="checkbox"
							checked={publish.tiktok}
							onChange={(e) => setPublish((p) => ({...p, tiktok: e.target.checked}))}
							className="h-4 w-4 rounded border-slate-700 bg-slate-900 accent-cyan-400"
						/>
						<span>Bật đẩy video vào mục Nháp (Drafts) TikTok khi đẩy hàng loạt</span>
					</label>

					{/* YouTube Shorts OAuth & Cấu hình */}
					<div id="youtube-auth" className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
						<div className="flex flex-wrap items-start justify-between gap-3">
							<div>
								<div className="text-xs font-semibold text-white">Kết nối YouTube Shorts (Google OAuth 2.0)</div>
								<div className="mt-0.5 text-xs">
									{youtubeStatus.ok ? (
										<span className="inline-flex items-center gap-1 text-emerald-300">
											<CheckCircle2 className="h-3.5 w-3.5" /> {youtubeStatus.message}
										</span>
									) : (
										<span className="text-amber-300">{youtubeStatus.message}</span>
									)}
								</div>
								{youtubeClientInfo.hasClientConfig && (
									<div className="mt-1 font-mono text-[11px] text-slate-400">
										Client ID: {youtubeClientInfo.clientIdMasked}
									</div>
								)}
							</div>
							<ReloginButton
								platform="youtube"
								label={youtubeStatus.ok ? 'Đăng nhập lại YouTube' : 'Kết nối YouTube'}
							/>
						</div>

						<form onSubmit={handleSaveYoutubeClient} className="space-y-2 border-t border-slate-800/80 pt-3">
							<div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
								<KeyRound className="h-3.5 w-3.5 text-rose-400" />
								<span>
									{youtubeClientInfo.hasClientConfig
										? 'Cập nhật Google OAuth Client (JSON hoặc ID/Secret)'
										: 'Bước 1: Nạp file client_secret_*.json hoặc nhập Client ID & Secret'}
								</span>
							</div>
							<input
								type="file"
								accept=".json"
								onChange={(e) => setYtJsonFile(e.target.files?.[0] ?? null)}
								className="block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-700"
							/>
							<div className="grid gap-2 sm:grid-cols-2">
								<input
									type="text"
									value={ytClientIdInput}
									onChange={(e) => setYtClientIdInput(e.target.value)}
									placeholder="Hoặc nhập Google Client ID"
									className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
								/>
								<input
									type="password"
									value={ytClientSecretInput}
									onChange={(e) => setYtClientSecretInput(e.target.value)}
									placeholder="Client Secret"
									className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
								/>
							</div>
							<button
								type="submit"
								disabled={savingYtClient || (!ytJsonFile && (!ytClientIdInput.trim() || !ytClientSecretInput.trim()))}
								className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50">
								{savingYtClient ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
								<span>Lưu Google OAuth</span>
							</button>
							{ytClientMsg && <p className="text-xs text-emerald-300">{ytClientMsg}</p>}
						</form>

						<div className="grid gap-3 border-t border-slate-800/80 pt-3 sm:grid-cols-2">
							<label className="flex items-center gap-2 text-xs text-slate-300">
								<input
									type="checkbox"
									checked={publish.youtube}
									onChange={(e) => setPublish((p) => ({...p, youtube: e.target.checked}))}
									className="h-4 w-4 rounded border-slate-700 bg-slate-900 accent-rose-400"
								/>
								<span>Bật đẩy YouTube Shorts khi đẩy hàng loạt</span>
							</label>
							<div>
								<label className="mb-1 block text-[11px] text-slate-400">Chế độ hiển thị YouTube mặc định</label>
								<select
									value={publish.youtubePrivacy}
									onChange={(e) =>
										setPublish((p) => ({...p, youtubePrivacy: e.target.value as YoutubePrivacy}))
									}
									className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white">
									<option value="private">Riêng tư (Private — an toàn để duyệt tay)</option>
									<option value="unlisted">Không công khai (Unlisted)</option>
									<option value="public">Công khai (Public)</option>
								</select>
							</div>
						</div>
					</div>
				</section>

				{/* 4. Kênh & Tỉ trọng 4 Pillars */}
				<section className="rounded-2xl border border-slate-800 bg-[#111520] p-5 space-y-4">
					<h2 className="text-base font-bold text-white">Kênh & Tỉ Trọng 4 Chủ Đề Gen Z</h2>

					<div className="grid gap-3 sm:grid-cols-2">
						<div>
							<label className="mb-1 block text-xs text-slate-400">Tên hiển thị Studio / Kênh</label>
							<input
								type="text"
								value={channelName}
								onChange={(e) => setChannelName(e.target.value)}
								className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white"
							/>
						</div>
						<div>
							<label className="mb-1 block text-xs text-slate-400">Mục tiêu video / ngày (tối đa 10)</label>
							<input
								type="number"
								min={1}
								max={10}
								value={videosPerDay}
								onChange={(e) => setVideosPerDay(Number(e.target.value) || 1)}
								className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white"
							/>
						</div>
					</div>

					<div className="space-y-2.5">
						<div className="text-xs text-slate-400">Trọng số phân bổ khi Radar gợi ý sản xuất (%)</div>
						{PILLARS.map((p) => (
							<div key={p.id} className="grid grid-cols-12 items-center gap-3">
								<span className="col-span-6 text-xs text-slate-200">{p.label}</span>
								<input
									type="range"
									min={0}
									max={100}
									value={weights[p.id] ?? 25}
									onChange={(e) => setWeights((prev) => ({...prev, [p.id]: Number(e.target.value)}))}
									className="col-span-4 accent-cyan-400"
								/>
								<span className="col-span-2 text-right font-mono text-xs text-cyan-300">{weights[p.id] ?? 25}%</span>
							</div>
						))}
					</div>
				</section>
			</div>
		</div>
	);
}
