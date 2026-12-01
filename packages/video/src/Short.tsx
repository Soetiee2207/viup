import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {z} from 'zod';
import {Cover} from './Cover';
import {TransitionPair} from './motion/transitions';
import {SceneStage} from './scenes/SceneStage';
import {ACCENT, CORAL, CYAN, displayText, FONT} from './scenes/shared';
import {Subtitle} from './Subtitle';
import {buildTimeline} from './timeline';
import type {Manifest} from './types';

export const shortSchema = z.object({
	music: z.string().describe('Nhạc nền mặc định trong public/ (spec.json có "music" thì ưu tiên theo mood/spec)'),
	musicVolume: z.number().min(0).max(1),
	sfxVolume: z.number().min(0).max(1),
	showSafeZone: z.boolean().optional(),
});

export type ShortProps = z.infer<typeof shortSchema> & {manifest?: Manifest};

const TRANSITION_FRAMES = 7;
export const COVER_FRAMES = 2;

const talkingNear = (envelope: number[], frame: number, radius: number) => {
	let talking = 0;
	for (let i = frame - radius; i <= frame + radius; i++) talking = Math.max(talking, envelope[i] ?? 0);
	return talking;
};

const musicVolume = (frame: number, manifest: Manifest, base: number, total: number) => {
	const {fps} = manifest;
	const duck = interpolate(talkingNear(manifest.envelope, frame, 6), [0.05, 0.3], [1, 0.4], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const fade = Math.min(
		interpolate(frame, [0, fps * 0.4], [0, 1], {extrapolateRight: 'clamp'}),
		interpolate(frame, [total - fps * 1.1, total], [1, 0], {extrapolateLeft: 'clamp'}),
	);
	return base * duck * fade;
};

const HookBanner: React.FC<{text: string; end: number}> = ({text, end}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const enter = spring({frame, fps, config: {damping: 16, stiffness: 190}});
	const out = interpolate(frame, [end - 5, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return (
		<div
			style={{
				...displayText,
				position: 'absolute',
				top: 145,
				left: 70,
				right: 70,
				fontSize: text.length > 18 ? 84 : 102,
				textTransform: 'uppercase',
				opacity: Math.min(enter, out),
				transform: `translateY(${(1 - enter) * 32}px)`,
			}}
		>
			{text}
			<div style={{margin: '16px auto 0', height: 10, width: 200 * enter, borderRadius: 5, background: ACCENT}} />
		</div>
	);
};

const SafeZoneGuideOverlay: React.FC<{sceneIndex: number; sceneName: string}> = ({sceneIndex, sceneName}) => (
	<AbsoluteFill style={{pointerEvents: 'none'}}>
		{/* Vùng cấm trên (120px) */}
		<div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 120, background: 'rgba(251,113,133,0.16)', borderBottom: `3px dashed ${CORAL}`}} />
		{/* Vùng cấm nút TikTok bên phải (135px) */}
		<div style={{position: 'absolute', top: 120, right: 0, bottom: 420, width: 135, background: 'rgba(251,113,133,0.16)', borderLeft: `3px dashed ${CORAL}`}} />
		{/* Vùng cấm caption đáy TikTok (420px) */}
		<div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 420, background: 'rgba(251,113,133,0.18)', borderTop: `3px dashed ${CORAL}`}} />
		{/* Badge định danh cảnh cho Visual QA */}
		<div
			style={{
				position: 'absolute',
				top: 24,
				left: 28,
				padding: '10px 20px',
				borderRadius: 12,
				background: 'rgba(15,23,42,0.9)',
				border: `2px solid ${CYAN}`,
				color: '#ffffff',
				fontFamily: FONT,
				fontSize: 30,
				fontWeight: 800,
			}}
		>
			#{String(sceneIndex + 1).padStart(2, '0')} · {sceneName}
		</div>
	</AbsoluteFill>
);

export const Short: React.FC<ShortProps> = ({manifest, ...p}) => {
	const frame = useCurrentFrame();
	const {fps, durationInFrames} = useVideoConfig();
	const timeline = useMemo(() => (manifest ? buildTimeline(manifest, durationInFrames) : null), [manifest, durationInFrames]);
	if (!manifest || !timeline) return null;
	const {scenes, sfx, hookEnd} = timeline;

	const i = Math.max(0, scenes.findLastIndex((s) => s.from <= frame));
	const scene = scenes[i];
	const prev = scenes[i - 1];
	const tf = frame - scene.from;
	const inTransition = Boolean(prev && tf < TRANSITION_FRAMES && scene.transition !== 'cut' && scene.transition !== 'flash');
	const progress = Easing.out(Easing.cubic)(Math.min(1, tf / TRANSITION_FRAMES));

	const env = manifest.envelope;
	const talk = ((env[frame - 1] ?? 0) + (env[frame] ?? 0) * 2 + (env[frame + 1] ?? 0)) / 4;
	const mouthState = manifest.mouth?.[frame];
	const music = manifest.music ?? (manifest.mood ? `music/${manifest.mood}.mp3` : p.music);

	return (
		<AbsoluteFill style={{background: '#070a14'}}>
			{inTransition && prev ? (
				<TransitionPair
					kind={scene.transition}
					progress={progress}
					durationInFrames={TRANSITION_FRAMES}
					prev={<SceneStage scene={prev} talk={talk} mouthState={mouthState} />}
					next={<SceneStage scene={scene} talk={talk} mouthState={mouthState} />}
				/>
			) : (
				<SceneStage scene={scene} talk={talk} mouthState={mouthState} />
			)}
			{scene.transition === 'flash' && tf < TRANSITION_FRAMES && (
				<AbsoluteFill style={{background: 'white', opacity: 0.45 * (1 - tf / TRANSITION_FRAMES)}} />
			)}
			{frame < hookEnd && manifest.hook && <HookBanner text={manifest.hook} end={hookEnd} />}
			{/* TikTok Safe Zone: chừa 135px lề phải cho nút Like/Comment/Share và 420px đáy cho caption */}
			<div style={{position: 'absolute', top: 1210, left: 44, right: 135}}>
				<Subtitle
					words={scene.words}
					startFrame={scene.from}
					who={scene.who}
					name={manifest.guest?.name}
					story={!!manifest.guest}
					preset={manifest.captionPreset}
					mood={scene.mood}
				/>
			</div>
			<Audio src={staticFile('voice.wav')} />
			{music && <Audio src={staticFile(music)} loop volume={(f) => musicVolume(f, manifest, p.musicVolume, durationInFrames)} />}
			{sfx.map((e, k) => (
				<Sequence key={k} from={e.frame} durationInFrames={fps * 2} layout="none">
					<Audio src={staticFile(`sfx/${e.sound}.mp3`)} volume={p.sfxVolume * e.volume * (talkingNear(env, e.frame, 2) > 0.3 ? 0.72 : 1)} />
				</Sequence>
			))}
			{frame < COVER_FRAMES && manifest.title && <Cover title={manifest.title} mood={manifest.mood ?? 'mystery'} guest={manifest.guest} />}
			{p.showSafeZone && <SafeZoneGuideOverlay sceneIndex={scene.index} sceneName={scene.scene} />}
		</AbsoluteFill>
	);
};
