import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Background} from '../Background';
import {CameraRig} from '../motion/CameraRig';
import {DynamicLighting} from '../motion/DynamicLighting';
import {GlitchFrame} from '../primitives';
import type {Scene as SceneData} from '../timeline';
import type {MouthState} from '../types';
import {ChatBubbleScene} from './ChatBubbleScene';
import {DebateCtaScene} from './DebateCtaScene';
import {DialogueStageScene} from './DialogueStageScene';
import {EvidenceBoardScene} from './EvidenceBoardScene';
import {FlowDiagramScene} from './FlowDiagramScene';
import {HookSlamScene} from './HookSlamScene';
import {MapPinScene} from './MapPinScene';
import {MeterGaugeScene} from './MeterGaugeScene';
import {MindBlownScene} from './MindBlownScene';
import {NarratorStageScene} from './NarratorStageScene';
import {ObjectSpotlightScene} from './ObjectSpotlightScene';
import {ACCENT, displayText, type SceneComponentProps} from './shared';
import {SplitCompareScene} from './SplitCompareScene';
import {SpotlightRedactScene} from './SpotlightRedactScene';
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
	'flow-diagram': FlowDiagramScene,
	'meter-gauge': MeterGaugeScene,
	'spotlight-redact': SpotlightRedactScene,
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
					fontSize: text.length > 16 ? 54 : 68,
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
	const lf = Math.max(0, frame - scene.from);
	const len = Math.max(1, scene.to - scene.from);
	const SceneComp = REGISTRY[scene.scene] ?? NarratorStageScene;
	const showGlitch = scene.transition === 'glitch-cut' || (scene.scene === 'hook-slam' && scene.mood !== 'funny');

	return (
		<AbsoluteFill style={{overflow: 'hidden'}}>
			<CameraRig
				camera={scene.camera}
				lf={lf}
				len={len}
				bgLayer={<Background kind={scene.bg} mood={scene.mood} emotion={scene.emotion} seed={scene.index} />}
				midLayer={<SceneComp scene={scene} talk={talk} mouthState={mouthState} lf={lf} len={len} />}
				fgLayer={
					<>
						<DynamicLighting
							mood={scene.mood}
							scene={scene.scene}
							talk={talk}
							lf={lf}
							len={len}
							lighting={scene.lighting}
						/>
						<GlitchFrame lf={lf} active={showGlitch} />
					</>
				}
			/>
			{scene.label && OPEN_STAGE_SCENES.has(scene.scene) && <LabelBanner text={scene.label} lf={lf} at={scene.labelAt} />}
		</AbsoluteFill>
	);
};
