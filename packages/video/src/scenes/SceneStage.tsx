import React, {useRef} from 'react';
import {AbsoluteFill, interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Background} from '../Background';
import {useGsapTimeline} from '../motion/useGsapTimeline';
import type {Scene as SceneData} from '../timeline';
import type {MouthState} from '../types';
import {ChatBubbleScene} from './ChatBubbleScene';
import {DebateCtaScene} from './DebateCtaScene';
import {DialogueStageScene} from './DialogueStageScene';
import {EvidenceBoardScene} from './EvidenceBoardScene';
import {HookSlamScene} from './HookSlamScene';
import {MapPinScene} from './MapPinScene';
import {MindBlownScene} from './MindBlownScene';
import {NarratorStageScene} from './NarratorStageScene';
import {ObjectSpotlightScene} from './ObjectSpotlightScene';
import {ACCENT, displayText, type SceneComponentProps} from './shared';
import {SplitCompareScene} from './SplitCompareScene';
import {StatRevealScene} from './StatRevealScene';
import {TimelineScene} from './TimelineScene';

const REGISTRY: Record<SceneData['scene'], React.FC<SceneComponentProps>> = {
	'hook-slam': HookSlamScene,
	'narrator-stage': NarratorStageScene,
	'evidence-board': EvidenceBoardScene,
	'map-pin': MapPinScene,
	timeline: TimelineScene,
	'stat-reveal': StatRevealScene,
	'split-compare': SplitCompareScene,
	'chat-bubble': ChatBubbleScene,
	'dialogue-stage': DialogueStageScene,
	'object-spotlight': ObjectSpotlightScene,
	'mind-blown': MindBlownScene,
	'debate-cta': DebateCtaScene,
};

const LabelBanner: React.FC<{text: string; lf: number; at: number}> = ({text, lf, at}) => {
	const {fps} = useVideoConfig();
	const s = spring({frame: lf - at, fps, config: {damping: 18, stiffness: 160}});
	return (
		<div
			style={{
				position: 'absolute',
				top: 155,
				left: 60,
				right: 60,
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				opacity: s,
			}}
		>
			<div
				style={{
					...displayText,
					fontSize: text.length > 16 ? 56 : 70,
					textTransform: 'uppercase',
					letterSpacing: '0.04em',
					transform: `translateY(${(1 - s) * 24}px)`,
				}}
			>
				{text}
			</div>
			<div style={{marginTop: 12, height: 8, width: 170 * s, borderRadius: 4, background: ACCENT}} />
		</div>
	);
};

// Các scene có khung card lớn hoặc StampBadge ở trên dùng chính scene.label làm StampBadge, không vẽ đè LabelBanner
const OPEN_STAGE_SCENES = new Set<SceneData['scene']>(['narrator-stage', 'object-spotlight', 'mind-blown', 'dialogue-stage']);

export const SceneStage: React.FC<{scene: SceneData; talk: number; mouthState?: MouthState}> = ({scene, talk, mouthState}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const lf = Math.max(0, frame - scene.from);
	const len = Math.max(1, scene.to - scene.from);

	// GSAP Paused Timeline điều khiển camera drift nhẹ nhàng theo từng scene
	const camRef = useRef<HTMLDivElement>(null);
	useGsapTimeline(
		camRef,
		(tl) => {
			if (scene.camera === 'pan-left') {
				tl.fromTo(camRef.current, {x: 18, scale: 1.05}, {x: -18, scale: 1.08, ease: 'none', duration: 1});
			} else if (scene.camera === 'pan-right') {
				tl.fromTo(camRef.current, {x: -18, scale: 1.05}, {x: 18, scale: 1.08, ease: 'none', duration: 1});
			} else if (scene.camera === 'closeup') {
				tl.fromTo(camRef.current, {scale: 1.08}, {scale: 1.13, ease: 'power1.out', duration: 1});
			} else {
				tl.fromTo(camRef.current, {scale: 1.02}, {scale: 1.06, ease: 'none', duration: 1});
			}
		},
		lf,
		len,
		[scene.index, scene.camera],
	);

	const punch = scene.camera === 'zoom-punch' ? (1 - spring({frame: lf, fps, config: {damping: 16, stiffness: 180}})) * 0.08 : 0;
	const amp = scene.camera === 'shake' && lf < 12 ? 9 * (1 - lf / 12) : 0;
	const dx = (random(`shx${frame}`) - 0.5) * 2 * amp;
	const dy = (random(`shy${frame}`) - 0.5) * 2 * amp;
	const ken = interpolate(lf, [0, len], [0, 0.02], {extrapolateRight: 'clamp'});
	const SceneComp = REGISTRY[scene.scene] ?? NarratorStageScene;

	return (
		<AbsoluteFill style={{overflow: 'hidden'}}>
			<AbsoluteFill style={{transform: `translate(${dx}px, ${dy}px) scale(${1 + ken + punch})`}}>
				<Background kind={scene.bg} mood={scene.mood} emotion={scene.emotion} seed={scene.index} />
				<div ref={camRef} style={{position: 'absolute', inset: 0}}>
					<SceneComp scene={scene} talk={talk} mouthState={mouthState} lf={lf} len={len} />
				</div>
			</AbsoluteFill>
			{scene.label && OPEN_STAGE_SCENES.has(scene.scene) && <LabelBanner text={scene.label} lf={lf} at={scene.labelAt} />}
		</AbsoluteFill>
	);
};
