'use client';

import {
	ArrowDown,
	ArrowUp,
	CheckCircle2,
	ChevronDown,
	ChevronUp,
	Clapperboard,
	Eye,
	Film,
	Image as ImageIcon,
	Loader2,
	Mic,
	Plus,
	Save,
	ShieldCheck,
	Sparkles,
	Trash2,
	Volume2,
	Wand2,
} from 'lucide-react';
import Link from 'next/link';
import {useEffect, useState} from 'react';
import type {ShotRecipe} from '@viup/video/recipes';
import type {
	Beat,
	Camera,
	CaptionPreset,
	Emotion,
	Mood,
	Pose,
	SceneArchetype,
	Sfx,
	Speaker,
	SpecLine,
	VideoSpec,
} from '@viup/video/types';
import {PillarBadge} from '@/components/PillarBadge';
import {RecipeGalleryModal} from '@/components/RecipeGalleryModal';

const MOODS: Mood[] = ['mystery', 'curious', 'eerie', 'funny', 'mindblown'];
const CAPTION_PRESETS: CaptionPreset[] = ['neon-pop', 'box-highlight', 'mystery-glow', 'comic-slam'];
const EMOTIONS: Emotion[] = ['binhthuong', 'ngacnhien', 'nghingo', 'hoanghot', 'vui', 'buon'];
const POSES: Pose[] = ['idle', 'point', 'think', 'shock', 'shrug', 'whisper', 'mindblown', 'hold-prop'];
const CAMERAS: Camera[] = [
	'wide',
	'closeup',
	'pan-left',
	'pan-right',
	'zoom-punch',
	'shake',
	'dolly-in',
	'dolly-out',
	'dutch-tilt',
	'whip-push',
	'handheld-breath',
];
const SCENES: SceneArchetype[] = [
	'hook-slam',
	'narrator-stage',
	'evidence-board',
	'map-pin',
	'timeline',
	'stat-reveal',
	'split-compare',
	'chat-bubble',
	'dialogue-stage',
	'object-spotlight',
	'mind-blown',
	'debate-cta',
	'flow-diagram',
	'meter-gauge',
	'spotlight-redact',
];
const SFX_LIST: (Sfx | 'none')[] = [
	'none',
	'whoosh',
	'whoosh-soft',
	'pop',
	'boing',
	'ding',
	'scratch',
	'vine-boom',
	'sub-drop',
	'riser',
	'glitch',
	'typing',
	'record-scratch',
	'shutter',
	'tick',
	'radar-ping',
	'paper-slide',
];

interface QaResult {
	pass: boolean;
	check: {errors: string[]; warnings: string[]; words: number};
	qa: {
		scores: Record<string, number>;
		issues: string[];
		pass: boolean;
		failed: string[];
	};
}

interface RenderJob {
	id: string;
	type?: string;
	scriptId?: number;
	status: 'running' | 'done' | 'error' | 'cancelled';
	stage: string;
	progress: number;
	logs: string[];
	day?: string;
	file?: string;
	error?: string;
}

interface VisualQaState {
	pass: boolean;
	summary: string;
	rounds: {
		round: number;
		scores: Record<string, number>;
		findings: {sceneIndex: number; severity: string; issue: string}[];
		patchesApplied: {lineIndex: number; beatIndex: number; action: string; value?: string}[];
	}[];
}

export function StudioEditor({
	scriptId,
	format,
	initialSpec,
	defaultTts,
	vieneuVoices,
	edgeVoices,
	voiceSamples,
	musicTracks,
	stylePacks = [],
}: {
	scriptId: number;
	format: string;
	initialSpec: VideoSpec;
	defaultTts: {engine: 'vieneu' | 'f5' | 'edge'; voice: string; refAudio?: string; device: 'auto' | 'cuda' | 'cpu'};
	vieneuVoices: {id: string; label: string}[];
	edgeVoices: {id: string; label: string}[];
	voiceSamples: {name: string; path: string}[];
	musicTracks: string[];
	stylePacks?: {id: string; name: string; mood: Mood; captionPreset: CaptionPreset; beatSync: boolean}[];
}) {
	const [spec, setSpec] = useState<VideoSpec>(initialSpec);
	const [tts, setTts] = useState(defaultTts);
	const [saving, setSaving] = useState(false);
	const [saveMsg, setSaveMsg] = useState('');

	const [expandedBeats, setExpandedBeats] = useState<Record<number, boolean>>({});
	const [recipeModalLine, setRecipeModalLine] = useState<number | null>(null);
	const [rewritingIdx, setRewritingIdx] = useState<number | null>(null);
	const [rewriteHints, setRewriteHints] = useState<Record<number, string>>({});

	const [directBusy, setDirectBusy] = useState(false);
	const [qaBusy, setQaBusy] = useState(false);
	const [qaResult, setQaResult] = useState<QaResult | null>(null);
	const [visualQaBusy, setVisualQaBusy] = useState(false);
	const [visualQaResult, setVisualQaResult] = useState<VisualQaState | null>(null);

	const [ttsBusy, setTtsBusy] = useState(false);
	const [ttsAudioUrl, setTtsAudioUrl] = useState('');
	const [ttsError, setTtsError] = useState('');

	const [stillsBusy, setStillsBusy] = useState(false);
	const [stillsData, setStillsData] = useState<{frames: string[]; sheet: string | null} | null>(null);
	const [stillsError, setStillsError] = useState('');
	const [selectedFrame, setSelectedFrame] = useState<string | null>(null);

	const [job, setJob] = useState<RenderJob | null>(null);
	const [renderError, setRenderError] = useState('');

	const totalWords = spec.lines.reduce((n, l) => n + l.text.trim().split(/\s+/).filter(Boolean).length, 0);

	// Khôi phục job render đang chạy (nếu rời trang / F5)
	useEffect(() => {
		let cancelled = false;
		fetch('/api/jobs', {cache: 'no-store'})
			.then((r) => r.json())
			.then((data: {ok?: boolean; tasks?: RenderJob[]}) => {
				if (cancelled || !data.ok || !Array.isArray(data.tasks)) return;
				const match =
					data.tasks.find((t) => t.type === 'render' && t.scriptId === scriptId && t.status === 'running') ??
					data.tasks.find((t) => t.type === 'render' && t.scriptId === scriptId);
				if (match) setJob(match);
			})
			.catch(() => {});
		return () => {
			cancelled = true;
		};
	}, [scriptId]);

	// Poll tiến trình render video MP4 khi job đang chạy
	useEffect(() => {
		if (!job || job.status !== 'running') return;
		const timer = setInterval(async () => {
			try {
				const res = await fetch(`/api/jobs/${job.id}`);
				const data = await res.json();
				if (data.ok && data.job) {
					setJob(data.job);
				}
			} catch {
				// Bỏ qua lỗi mạng tạm thời khi polling.
			}
		}, 1200);
		return () => clearInterval(timer);
	}, [job]);

	const updateLine = (index: number, patch: Partial<SpecLine>) => {
		setSpec((prev) => ({
			...prev,
			lines: prev.lines.map((line, i) => (i === index ? {...line, ...patch} : line)),
		}));
	};

	const updateFirstBeat = (index: number, patch: Partial<Beat>) => {
		setSpec((prev) => ({
			...prev,
			lines: prev.lines.map((line, i) => {
				if (i !== index) return line;
				const currentBeats: Beat[] =
					line.beats && line.beats.length > 0 ? line.beats : [{scene: 'narrator-stage' as SceneArchetype}];
				const updated: Beat[] = [{...currentBeats[0], ...patch}, ...currentBeats.slice(1)];
				return {...line, beats: updated};
			}),
		}));
	};

	const moveLine = (index: number, delta: -1 | 1) => {
		const target = index + delta;
		if (target < 0 || target >= spec.lines.length) return;
		setSpec((prev) => {
			const next = [...prev.lines];
			const [item] = next.splice(index, 1);
			next.splice(target, 0, item);
			return {...prev, lines: next};
		});
	};

	const addLineAfter = (index: number) => {
		setSpec((prev) => {
			const next = [...prev.lines];
			next.splice(index + 1, 0, {
				text: 'Câu thoại mới...',
				speaker: 'host',
				emotion: 'binhthuong',
				pose: 'point',
				camera: 'wide',
				beats: [{scene: 'narrator-stage', sfx: 'whoosh'}],
			});
			return {...prev, lines: next};
		});
	};

	const deleteLine = (index: number) => {
		if (spec.lines.length <= 2) return;
		setSpec((prev) => ({
			...prev,
			lines: prev.lines.filter((_, i) => i !== index),
		}));
	};

	const handleSave = async () => {
		setSaving(true);
		setSaveMsg('');
		try {
			const res = await fetch(`/api/studio/${scriptId}/save`, {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({spec}),
			});
			const data = await res.json();
			setSaveMsg(res.ok && data.ok ? 'Đã lưu kịch bản!' : data.error ?? 'Lỗi khi lưu.');
		} finally {
			setSaving(false);
		}
	};

	const handleQa = async () => {
		setQaBusy(true);
		try {
			const res = await fetch(`/api/studio/${scriptId}/qa`, {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({spec}),
			});
			const data = await res.json();
			if (res.ok && data.ok) {
				setQaResult({pass: data.pass, check: data.check, qa: data.qa});
			}
		} finally {
			setQaBusy(false);
		}
	};

	const handleRewriteLine = async (index: number) => {
		setRewritingIdx(index);
		try {
			const res = await fetch(`/api/studio/${scriptId}/rewrite-line`, {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({
					spec,
					lineIndex: index,
					instruction: rewriteHints[index] || undefined,
				}),
			});
			const data = await res.json();
			if (res.ok && data.ok && data.line) {
				updateLine(index, data.line);
			} else {
				alert(data.error ?? 'AI không thể viết lại câu này.');
			}
		} finally {
			setRewritingIdx(null);
		}
	};

	const handleTtsPreview = async (sampleText?: string) => {
		setTtsBusy(true);
		setTtsError('');
		try {
			const text = sampleText?.trim() || spec.lines[0]?.text || spec.hook || 'Xin chào bạn đến với kênh của mình.';
			const res = await fetch('/api/tts/preview', {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({
					text,
					engine: tts.engine,
					voice: tts.voice,
					refAudio: tts.refAudio,
					device: tts.device,
				}),
			});
			const data = await res.json();
			if (!res.ok || !data.ok) {
				setTtsError(data.error ?? 'Không thể tạo giọng nói thử.');
				return;
			}
			setTtsAudioUrl(data.url);
		} catch (err) {
			setTtsError(err instanceof Error ? err.message : 'Lỗi kết nối.');
		} finally {
			setTtsBusy(false);
		}
	};

	const handleDirectSpec = async () => {
		setDirectBusy(true);
		setSaveMsg('');
		try {
			const res = await fetch(`/api/studio/${scriptId}/direct`, {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({spec, stylePackId: spec.stylePack}),
			});
			const data = await res.json();
			if (res.ok && data.ok && data.spec) {
				setSpec(data.spec);
				setSaveMsg('Đã đạo diễn lại hình ảnh & Shot Recipes!');
			} else {
				setSaveMsg(data.error ?? 'Lỗi Director AI Pass 2.');
			}
		} finally {
			setDirectBusy(false);
		}
	};

	const handleVisualQa = async () => {
		setVisualQaBusy(true);
		setStillsError('');
		try {
			const res = await fetch(`/api/studio/${scriptId}/visual-qa`, {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({spec, tts}),
			});
			const data = await res.json();
			if (!res.ok || !data.ok) {
				setStillsError(data.error ?? 'Lỗi Visual QA.');
				return;
			}
			if (data.spec) setSpec(data.spec);
			setVisualQaResult({
				pass: Boolean(data.pass),
				summary: data.summary ?? '',
				rounds: data.rounds ?? [],
			});
			setStillsData({frames: data.frames ?? [], sheet: data.sheet ?? null});
			setSelectedFrame(data.sheet ?? data.frames?.[0] ?? null);
		} catch (err) {
			setStillsError(err instanceof Error ? err.message : 'Lỗi kết nối Visual QA.');
		} finally {
			setVisualQaBusy(false);
		}
	};

	const applyRecipeToLine = (lineIndex: number, recipe: ShotRecipe) => {
		setSpec((prev) => ({
			...prev,
			lines: prev.lines.map((line, i) => {
				if (i !== lineIndex) return line;
				const currentBeats: Beat[] =
					line.beats && line.beats.length > 0 ? line.beats : [{scene: recipe.scene}];
				const first = currentBeats[0];
				const nextFirst: Beat = {
					...first,
					recipe: recipe.id,
					scene: recipe.scene,
					camera: recipe.defaultCamera,
					transition: recipe.defaultTransition,
					sfx: recipe.defaultSfx,
					preCutSfx: recipe.preCutSfx,
					label: first.label || recipe.sampleLabel,
					props: first.props?.length ? first.props : recipe.sampleProps,
					visualData: first.visualData ?? recipe.sampleVisualData,
				};
				return {
					...line,
					camera: recipe.defaultCamera,
					beats: [nextFirst, ...currentBeats.slice(1)],
				};
			}),
		}));
	};

	const handleRenderStills = async () => {
		setStillsBusy(true);
		setStillsError('');
		try {
			const res = await fetch(`/api/studio/${scriptId}/stills`, {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({spec, tts}),
			});
			const data = await res.json();
			if (!res.ok || !data.ok) {
				setStillsError(data.error ?? 'Lỗi render storyboard stills.');
				return;
			}
			setStillsData({frames: data.frames ?? [], sheet: data.sheet ?? null});
			setSelectedFrame(data.frames?.[0] ?? data.sheet ?? null);
		} catch (err) {
			setStillsError(err instanceof Error ? err.message : 'Lỗi kết nối.');
		} finally {
			setStillsBusy(false);
		}
	};

	const handleStartRender = async () => {
		setRenderError('');
		try {
			const res = await fetch(`/api/studio/${scriptId}/render`, {
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify({spec, tts}),
			});
			const data = await res.json();
			if (!res.ok || !data.ok) {
				setRenderError(data.error ?? 'Không thể khởi chạy render.');
				return;
			}
			setJob({
				id: data.jobId,
				scriptId,
				status: 'running',
				stage: 'Đang khởi tạo...',
				progress: 5,
				logs: [],
			});
		} catch (err) {
			setRenderError(err instanceof Error ? err.message : 'Lỗi kết nối.');
		}
	};

	const voiceOptions = tts.engine === 'edge' ? edgeVoices : vieneuVoices;

	return (
		<div className="space-y-6">
			{/* Top Action Bar */}
			<div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#111520] p-4">
				<div className="flex flex-wrap items-center gap-3">
					<Link href="/studio" className="text-xs font-medium text-slate-400 hover:text-white">
						← Trạm Kịch Bản
					</Link>
					<span className="text-slate-700">/</span>
					<span className="font-mono text-xs text-slate-400">#{scriptId}</span>
					<PillarBadge pillar={format} />
					<span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-xs text-slate-300">
						{spec.lines.length} câu · {totalWords} từ
					</span>
					{saveMsg && <span className="text-xs font-medium text-emerald-300">{saveMsg}</span>}
				</div>

				<div className="flex flex-wrap items-center gap-2">
					<button
						type="button"
						disabled={saving}
						onClick={handleSave}
						className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50">
						{saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5 text-cyan-400" />}
						<span>Lưu Kịch Bản</span>
					</button>
					<button
						type="button"
						disabled={directBusy}
						onClick={handleDirectSpec}
						className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-50">
						{directBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Clapperboard className="h-3.5 w-3.5" />}
						<span>{directBusy ? 'Đang đạo diễn...' : 'Đạo Diễn AI (Pass 2)'}</span>
					</button>
					<button
						type="button"
						disabled={qaBusy}
						onClick={handleQa}
						className="inline-flex items-center gap-1.5 rounded-xl border border-fuchsia-500/40 bg-fuchsia-500/15 px-3.5 py-2 text-xs font-semibold text-fuchsia-200 transition hover:bg-fuchsia-500/25 disabled:opacity-50">
						{qaBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
						<span>{qaBusy ? 'Đang chấm QA...' : 'Chạy QA Kiểm Tra'}</span>
					</button>
				</div>
			</div>

			{/* 2-Column Workspace */}
			<div className="grid gap-6 lg:grid-cols-12">
				{/* Cột trái: Trình biên tập kịch bản & hoạt cảnh */}
				<div className="space-y-5 lg:col-span-7">
					{/* Metadata: Title, Hook, Mood, Music, Guest */}
					<section className="rounded-2xl border border-slate-800 bg-[#111520] p-5 space-y-4">
						<div className="grid gap-4 sm:grid-cols-2">
							<div>
								<label className="mb-1 block text-xs font-semibold text-slate-400">Tiêu đề Video</label>
								<input
									type="text"
									value={spec.title ?? ''}
									onChange={(e) => setSpec((p) => ({...p, title: e.target.value}))}
									className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
								/>
							</div>
							<div>
								<label className="mb-1 block text-xs font-semibold text-slate-400">Hook 3 Giây Đầu (Text Cover)</label>
								<input
									type="text"
									value={spec.hook ?? ''}
									onChange={(e) => setSpec((p) => ({...p, hook: e.target.value}))}
									className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-amber-200 focus:border-cyan-400 focus:outline-none"
								/>
							</div>
						</div>

						<div className="grid gap-4 sm:grid-cols-2">
							<div>
								<label className="mb-1 block text-xs font-semibold text-slate-400">Mood Kể Chuyện</label>
								<select
									value={spec.mood ?? 'curious'}
									onChange={(e) => setSpec((p) => ({...p, mood: e.target.value as Mood}))}
									className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-200 focus:border-cyan-400 focus:outline-none">
									{MOODS.map((m) => (
										<option key={m} value={m}>
											{m}
										</option>
									))}
								</select>
							</div>
							<div>
								<label className="mb-1 block text-xs font-semibold text-slate-400">Nhạc Nền (.mp3)</label>
								<select
									value={spec.music ?? ''}
									onChange={(e) => setSpec((p) => ({...p, music: e.target.value || undefined}))}
									className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-200 focus:border-cyan-400 focus:outline-none">
									<option value="">Tự chọn theo Mood</option>
									{musicTracks.map((m) => (
										<option key={m} value={m}>
											{m}
										</option>
									))}
								</select>
							</div>
						</div>

						<div className="grid gap-4 sm:grid-cols-3 pt-1">
							<div>
								<label className="mb-1 block text-xs font-semibold text-slate-400">Style Pack (Motion.md)</label>
								<select
									value={spec.stylePack ?? ''}
									onChange={(e) => {
										const id = e.target.value || undefined;
										const found = stylePacks.find((s) => s.id === id);
										setSpec((p) => ({
											...p,
											stylePack: id,
											mood: found?.mood ?? p.mood,
											captionPreset: found?.captionPreset ?? p.captionPreset,
											beatSync: found?.beatSync ?? p.beatSync,
										}));
									}}
									className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none">
									<option value="">Tự động theo chủ đề</option>
									{stylePacks.map((sp) => (
										<option key={sp.id} value={sp.id}>
											{sp.name}
										</option>
									))}
								</select>
							</div>
							<div>
								<label className="mb-1 block text-xs font-semibold text-slate-400">Kiểu Phụ Đề</label>
								<select
									value={spec.captionPreset ?? ''}
									onChange={(e) => setSpec((p) => ({...p, captionPreset: (e.target.value || undefined) as CaptionPreset | undefined}))}
									className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none">
									<option value="">Tự động theo Mood</option>
									{CAPTION_PRESETS.map((cp) => (
										<option key={cp} value={cp}>
											{cp}
										</option>
									))}
								</select>
							</div>
							<div className="flex items-end">
								<label className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-200">
									<span>Beat-Synced Cuts</span>
									<input
										type="checkbox"
										checked={spec.beatSync !== false}
										onChange={(e) => setSpec((p) => ({...p, beatSync: e.target.checked}))}
										className="h-4 w-4 accent-cyan-400"
									/>
								</label>
							</div>
						</div>
					</section>

					{/* Kết quả QA nếu có */}
					{qaResult && (
						<section
							className={`rounded-2xl border p-4 text-xs ${
								qaResult.pass
									? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
									: 'border-rose-500/40 bg-rose-500/10 text-rose-200'
							}`}>
							<div className="flex items-center justify-between font-bold">
								<span>{qaResult.pass ? 'QA Đạt Chuẩn TikTok Gen Z' : 'Cần chỉnh lại một số tiêu chí QA'}</span>
								<span>{qaResult.check.words} từ</span>
							</div>
							<div className="mt-3 flex flex-wrap gap-2">
								{Object.entries(qaResult.qa.scores).map(([k, v]) => (
									<span
										key={k}
										className={`rounded-md border px-2 py-0.5 font-mono ${
											v < 4
												? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
												: 'border-slate-700 bg-slate-900/80 text-slate-200'
										}`}>
										{k}: {v}/5
									</span>
								))}
							</div>
							{[...qaResult.check.errors, ...qaResult.qa.issues, ...qaResult.check.warnings].length > 0 && (
								<ul className="mt-3 list-disc space-y-1 pl-4 text-slate-200">
									{[...qaResult.check.errors, ...qaResult.qa.issues, ...qaResult.check.warnings].map((msg, i) => (
										<li key={i}>{msg}</li>
									))}
								</ul>
							)}
						</section>
					)}

					{/* Danh sách từng câu thoại */}
					<div className="space-y-3">
						{spec.lines.map((line, idx) => {
							const beat0 = line.beats?.[0];
							const isBeatOpen = Boolean(expandedBeats[idx]);
							return (
								<div key={idx} className="rounded-2xl border border-slate-800/90 bg-[#111520] p-4">
									<div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
										<div className="flex items-center gap-2">
											<span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs font-bold text-cyan-300">
												#{idx + 1}
											</span>
											<select
												value={line.speaker ?? 'host'}
												onChange={(e) => updateLine(idx, {speaker: e.target.value as Speaker})}
												className="rounded-lg border border-slate-700 bg-slate-950/70 px-2 py-1 text-xs text-slate-200">
												<option value="host">Host (2D Rig)</option>
												<option value="guest">Khách mời</option>
											</select>
											{(beat0?.recipe || beat0?.scene) && (
												<button
													type="button"
													onClick={() => setRecipeModalLine(idx)}
													className="rounded-full border border-fuchsia-500/30 bg-fuchsia-500/10 px-2.5 py-0.5 text-[11px] font-medium text-fuchsia-300 hover:bg-fuchsia-500/20">
													{beat0.recipe ? `${beat0.recipe} · ${beat0.scene ?? ''}` : beat0.scene}
												</button>
											)}
										</div>

										<div className="flex items-center gap-1">
											<button
												type="button"
												onClick={() => handleTtsPreview(line.text)}
												title="Nghe thử câu này"
												className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-cyan-300">
												<Volume2 className="h-3.5 w-3.5" />
											</button>
											<button
												type="button"
												onClick={() => moveLine(idx, -1)}
												disabled={idx === 0}
												className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 disabled:opacity-30">
												<ArrowUp className="h-3.5 w-3.5" />
											</button>
											<button
												type="button"
												onClick={() => moveLine(idx, 1)}
												disabled={idx === spec.lines.length - 1}
												className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 disabled:opacity-30">
												<ArrowDown className="h-3.5 w-3.5" />
											</button>
											<button
												type="button"
												onClick={() => addLineAfter(idx)}
												title="Thêm câu bên dưới"
												className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-emerald-300">
												<Plus className="h-3.5 w-3.5" />
											</button>
											<button
												type="button"
												onClick={() => deleteLine(idx)}
												disabled={spec.lines.length <= 2}
												className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-30">
												<Trash2 className="h-3.5 w-3.5" />
											</button>
										</div>
									</div>

									<textarea
										rows={2}
										value={line.text}
										onChange={(e) => updateLine(idx, {text: e.target.value})}
										className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-sm leading-relaxed text-white focus:border-cyan-400 focus:outline-none"
									/>

									{/* Controls: Emotion, Pose, Camera, Delivery */}
									<div className="mt-2.5 grid gap-2 sm:grid-cols-4">
										<select
											value={line.emotion ?? 'binhthuong'}
											onChange={(e) => updateLine(idx, {emotion: e.target.value as Emotion})}
											className="rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs text-slate-300">
											{EMOTIONS.map((em) => (
												<option key={em} value={em}>
													Cảm xúc: {em}
												</option>
											))}
										</select>
										<select
											value={line.pose ?? 'idle'}
											onChange={(e) => updateLine(idx, {pose: e.target.value as Pose})}
											className="rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs text-slate-300">
											{POSES.map((p) => (
												<option key={p} value={p}>
													Pose: {p}
												</option>
											))}
										</select>
										<select
											value={line.camera ?? 'wide'}
											onChange={(e) => updateLine(idx, {camera: e.target.value as Camera})}
											className="rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs text-slate-300">
											{CAMERAS.map((c) => (
												<option key={c} value={c}>
													Cam: {c}
												</option>
											))}
										</select>
										<button
											type="button"
											onClick={() => setExpandedBeats((p) => ({...p, [idx]: !isBeatOpen}))}
											className="inline-flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:border-slate-700">
											<span>Hoạt cảnh & SFX</span>
											{isBeatOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
										</button>
									</div>

									{isBeatOpen && (
										<div className="mt-3 space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
											<div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
												<span className="text-[11px] text-slate-400">
													Recipe:{' '}
													<strong className="font-mono text-cyan-300">{beat0?.recipe ?? '(chưa gắn recipe)'}</strong>
												</span>
												<button
													type="button"
													onClick={() => setRecipeModalLine(idx)}
													className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/25">
													<Sparkles className="h-3 w-3" />
													<span>Chọn Shot Recipe</span>
												</button>
											</div>
											<div className="grid gap-2 sm:grid-cols-3">
												<div>
													<label className="mb-1 block text-[11px] text-slate-400">Scene Archetype</label>
													<select
														value={beat0?.scene ?? 'narrator-stage'}
														onChange={(e) => updateFirstBeat(idx, {scene: e.target.value as SceneArchetype})}
														className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white">
														{SCENES.map((s) => (
															<option key={s} value={s}>
																{s}
															</option>
														))}
													</select>
												</div>
												<div>
													<label className="mb-1 block text-[11px] text-slate-400">Hiệu ứng âm thanh (SFX)</label>
													<select
														value={beat0?.sfx ?? 'none'}
														onChange={(e) => updateFirstBeat(idx, {sfx: e.target.value as Sfx | 'none'})}
														className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white">
														{SFX_LIST.map((s) => (
															<option key={s} value={s}>
																{s}
															</option>
														))}
													</select>
												</div>
												<div>
													<label className="mb-1 block text-[11px] text-slate-400">Nhãn nổi bật trên hình</label>
													<input
														type="text"
														value={beat0?.label ?? ''}
														onChange={(e) => updateFirstBeat(idx, {label: e.target.value})}
														placeholder="VD: BÍ ẨN NÃO BỘ"
														className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white"
													/>
												</div>
											</div>
										</div>
									)}

									{/* AI viết lại câu */}
									<div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-slate-800/70 pt-2.5">
										<input
											type="text"
											value={rewriteHints[idx] ?? ''}
											onChange={(e) => setRewriteHints((p) => ({...p, [idx]: e.target.value}))}
											placeholder="Ghi chú sửa câu cho AI (tùy chọn): gắt hơn, hài hơn..."
											className="flex-1 rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1 text-xs text-slate-300 placeholder:text-slate-600 focus:border-cyan-500/50 focus:outline-none"
										/>
										<button
											type="button"
											disabled={rewritingIdx !== null}
											onClick={() => handleRewriteLine(idx)}
											className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50">
											{rewritingIdx === idx ? (
												<Loader2 className="h-3 w-3 animate-spin" />
											) : (
												<Wand2 className="h-3 w-3" />
											)}
											<span>AI viết lại câu</span>
										</button>
									</div>
								</div>
							);
						})}
					</div>
				</div>

				{/* Cột phải: TTS Voice + Storyboard Stills + Render MP4 */}
				<div className="space-y-5 lg:col-span-5">
					{/* Panel Giọng Đọc TTS */}
					<section className="rounded-2xl border border-slate-800 bg-[#111520] p-5 space-y-4">
						<div className="flex items-center justify-between">
							<h2 className="flex items-center gap-2 text-sm font-bold text-white">
								<Mic className="h-4 w-4 text-fuchsia-400" />
								<span>Giọng Lồng Tiếng AI</span>
							</h2>
							<span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] uppercase text-cyan-300">
								{tts.device}
							</span>
						</div>

						<div className="grid gap-3 sm:grid-cols-2">
							<div>
								<label className="mb-1 block text-xs text-slate-400">Engine TTS</label>
								<select
									value={tts.engine}
									onChange={(e) => {
										const engine = e.target.value as 'vieneu' | 'f5' | 'edge';
										const defaultVoice = engine === 'edge' ? edgeVoices[0].id : vieneuVoices[0].id;
										setTts((p) => ({...p, engine, voice: defaultVoice}));
									}}
									className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white">
									<option value="vieneu">VieNeu-TTS (GPU CUDA)</option>
									<option value="f5">F5-TTS Vietnamese</option>
									<option value="edge">Edge-TTS (Nhanh/Online)</option>
								</select>
							</div>
							<div>
								<label className="mb-1 block text-xs text-slate-400">Giọng preset</label>
								<select
									value={tts.voice}
									onChange={(e) => setTts((p) => ({...p, voice: e.target.value}))}
									className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white">
									{voiceOptions.map((v) => (
										<option key={v.id} value={v.id}>
											{v.label}
										</option>
									))}
								</select>
							</div>
						</div>

						{voiceSamples.length > 0 && (
							<div>
								<label className="mb-1 block text-xs text-slate-400">Voice Clone Sample (tùy chọn)</label>
								<select
									value={tts.refAudio ?? ''}
									onChange={(e) => setTts((p) => ({...p, refAudio: e.target.value || undefined}))}
									className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white">
									<option value="">Dùng preset mặc định (không clone)</option>
									{voiceSamples.map((s) => (
										<option key={s.name} value={s.path}>
											{s.name}
										</option>
									))}
								</select>
							</div>
						)}

						<button
							type="button"
							disabled={ttsBusy}
							onClick={() => handleTtsPreview()}
							className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-fuchsia-500/40 bg-fuchsia-500/15 px-4 py-2.5 text-xs font-bold text-fuchsia-200 transition hover:bg-fuchsia-500/25 disabled:opacity-50">
							{ttsBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}
							<span>{ttsBusy ? 'Đang tổng hợp giọng nói...' : 'Nghe Thử Giọng Câu Mở Đầu'}</span>
						</button>

						{ttsError && <p className="text-xs text-rose-400">{ttsError}</p>}
						{ttsAudioUrl && <audio key={ttsAudioUrl} controls autoPlay src={ttsAudioUrl} className="w-full" />}
					</section>

					{/* Panel Xem trước Storyboard Stills & Visual QA */}
					<section className="rounded-2xl border border-slate-800 bg-[#111520] p-5 space-y-4">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<h2 className="flex items-center gap-2 text-sm font-bold text-white">
								<ImageIcon className="h-4 w-4 text-cyan-400" />
								<span>Storyboard 2D & Visual QA</span>
							</h2>
							<div className="flex flex-wrap items-center gap-2">
								<button
									type="button"
									disabled={stillsBusy || visualQaBusy}
									onClick={handleRenderStills}
									className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50">
									{stillsBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
									<span>{stillsBusy ? 'Đang chụp Stills...' : 'Xem trước Storyboard'}</span>
								</button>
								<button
									type="button"
									disabled={visualQaBusy || stillsBusy}
									onClick={handleVisualQa}
									className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50">
									{visualQaBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />}
									<span>{visualQaBusy ? 'Đang Visual QA...' : 'Visual QA & Tự Sửa'}</span>
								</button>
							</div>
						</div>

						{visualQaResult && (
							<div
								className={`rounded-xl border p-3 text-xs ${
									visualQaResult.pass
										? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
										: 'border-amber-500/40 bg-amber-500/10 text-amber-200'
								}`}>
								<div className="font-bold">{visualQaResult.summary}</div>
								{visualQaResult.rounds.at(-1)?.scores && (
									<div className="mt-2 flex flex-wrap gap-1.5">
										{Object.entries(visualQaResult.rounds.at(-1)!.scores).map(([k, v]) => (
											<span
												key={k}
												className="rounded border border-slate-700 bg-slate-900/80 px-2 py-0.5 font-mono text-[11px] text-slate-200">
												{k}: {v}/5
											</span>
										))}
									</div>
								)}
								{(visualQaResult.rounds.at(-1)?.findings ?? []).length > 0 && (
									<ul className="mt-2 list-disc space-y-0.5 pl-4 text-slate-200">
										{visualQaResult.rounds.at(-1)!.findings.slice(0, 5).map((f, i) => (
											<li key={i}>
												Cảnh #{f.sceneIndex}: {f.issue}
											</li>
										))}
									</ul>
								)}
							</div>
						)}

						{stillsError && <p className="text-xs text-rose-400">{stillsError}</p>}

						{selectedFrame && (
							<div className="overflow-hidden rounded-xl border border-slate-800 bg-black/50 p-2">
								<img src={selectedFrame} alt="Storyboard frame" className="mx-auto max-h-[420px] rounded-lg object-contain" />
							</div>
						)}

						{stillsData && (
							<div className="flex gap-2 overflow-x-auto pb-1">
								{stillsData.sheet && (
									<button
										type="button"
										onClick={() => setSelectedFrame(stillsData.sheet)}
										className={`shrink-0 overflow-hidden rounded-lg border-2 ${
											selectedFrame === stillsData.sheet ? 'border-cyan-400' : 'border-slate-800'
										}`}>
										<img src={stillsData.sheet} alt="Sheet" className="h-20 w-auto object-cover" />
									</button>
								)}
								{stillsData.frames.map((frameUrl, idx) => (
									<button
										key={frameUrl}
										type="button"
										onClick={() => setSelectedFrame(frameUrl)}
										className={`shrink-0 overflow-hidden rounded-lg border-2 ${
											selectedFrame === frameUrl ? 'border-cyan-400' : 'border-slate-800'
										}`}>
										<img src={frameUrl} alt={`Frame ${idx}`} className="h-20 w-auto object-cover" />
									</button>
								))}
							</div>
						)}
					</section>

					{/* Panel Render MP4 Hoàn Chỉnh */}
					<section className="rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-[#111928] to-[#121321] p-5 space-y-4">
						<h2 className="flex items-center gap-2 text-sm font-bold text-white">
							<Film className="h-4 w-4 text-emerald-400" />
							<span>Xuất Video TikTok MP4 (1080×1920)</span>
						</h2>

						<button
							type="button"
							disabled={job?.status === 'running'}
							onClick={handleStartRender}
							className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-4 py-3 text-sm font-bold text-slate-950 transition hover:brightness-110 disabled:opacity-50">
							{job?.status === 'running' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Film className="h-4 w-4" />}
							<span>{job?.status === 'running' ? 'Đang Render Video...' : 'Render Video MP4'}</span>
						</button>

						{renderError && <p className="text-xs text-rose-400">{renderError}</p>}

						{job && (
							<div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-xs">
								<div className="flex items-center justify-between gap-2">
									<span className="font-semibold text-slate-200">{job.stage}</span>
									<div className="flex items-center gap-2">
										<span className="font-mono text-cyan-300">{job.progress}%</span>
										{job.status === 'running' && (
											<button
												type="button"
												onClick={async () => {
													await fetch(`/api/jobs/${job.id}/cancel`, {method: 'POST'});
													const r = await fetch(`/api/jobs/${job.id}`);
													const d = await r.json();
													if (d.ok && d.job) setJob(d.job);
												}}
												className="rounded bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-300 hover:bg-rose-500/25">
												Hủy
											</button>
										)}
									</div>
								</div>
								<div className="h-2 overflow-hidden rounded-full bg-slate-800">
									<div
										className={`h-full transition-all duration-300 ${
											job.status === 'error'
												? 'bg-rose-500'
												: job.status === 'done'
													? 'bg-emerald-400'
													: 'bg-cyan-400'
										}`}
										style={{width: `${job.progress}%`}}
									/>
								</div>

								{job.status === 'done' && job.day && job.file && (
									<Link
										href={`/videos?day=${job.day}&file=${encodeURIComponent(job.file)}`}
										className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500/20 px-3 py-2 font-bold text-emerald-300 ring-1 ring-emerald-500/40 hover:bg-emerald-500/30">
										<CheckCircle2 className="h-4 w-4" />
										<span>Mở Video Trong Thư Viện & Safe-Zone →</span>
									</Link>
								)}

								{job.status === 'error' && <p className="text-rose-400">{job.error}</p>}

								{job.logs.length > 0 && (
									<pre className="max-h-32 overflow-y-auto whitespace-pre-wrap rounded-lg bg-black/50 p-2 font-mono text-[10px] text-slate-400">
										{job.logs.slice(-8).join('\n')}
									</pre>
								)}
							</div>
						)}
					</section>
				</div>
			</div>

			<RecipeGalleryModal
				open={recipeModalLine !== null}
				currentRecipeId={recipeModalLine !== null ? spec.lines[recipeModalLine]?.beats?.[0]?.recipe : undefined}
				onClose={() => setRecipeModalLine(null)}
				onSelect={(recipe) => {
					if (recipeModalLine !== null) applyRecipeToLine(recipeModalLine, recipe);
				}}
			/>
		</div>
	);
}
