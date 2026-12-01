import React from 'react';
import {Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/google-fonts/BeVietnamPro';
import {easeAt} from '../motion/presets';
import {HumanCharacter} from '../rig';
import type {MouthState, Pose} from '../types';
import type {Scene as SceneData} from '../timeline';

const {fontFamily} = loadFont('normal', {weights: ['600', '700', '800'], subsets: ['vietnamese', 'latin']});

export const ACCENT = '#f5b841';
export const CYAN = '#38bdf8';
export const CORAL = '#fb7185';
export const EMERALD = '#34d399';
export const FONT = fontFamily;

export const displayText: React.CSSProperties = {
	fontFamily,
	fontWeight: 800,
	color: '#ffffff',
	textShadow: '0 6px 28px rgba(0,0,0,0.65), 0 2px 6px rgba(0,0,0,0.55)',
	textAlign: 'center',
	lineHeight: 1.16,
	letterSpacing: '-0.015em',
};

export type SceneComponentProps = {
	scene: SceneData;
	talk: number;
	mouthState?: MouthState;
	lf: number;
	len: number;
};

export const IconBadge: React.FC<{icon: string; size?: number; style?: React.CSSProperties}> = ({icon, size = 120, style}) => (
	<Img
		src={staticFile(`icons/${icon}.svg`)}
		style={{width: size, height: size, display: 'block', filter: 'drop-shadow(0 14px 20px rgba(0,0,0,0.45))', ...style}}
	/>
);

export const CornerHost: React.FC<{
	scene: SceneData;
	talk: number;
	mouthState?: MouthState;
	lf: number;
	pose?: Pose;
	size?: number;
	left?: number;
	top?: number;
	lookX?: number;
}> = ({scene, talk, mouthState, lf, pose, size = 340, left = 12, top = 840, lookX = 0.55}) => {
	const p = easeAt(lf, 0, 10, 'smoothOut');
	return (
		<div
			style={{
				position: 'absolute',
				left,
				top,
				transform: `translateY(${(1 - p) * 140}px)`,
				opacity: Math.min(1, p * 1.4),
			}}
		>
			<HumanCharacter
				width={size}
				emotion={scene.emotion}
				pose={pose ?? scene.pose}
				talk={scene.who === 'host' ? talk : 0}
				mouthState={scene.who === 'host' ? mouthState : 'closed'}
				lineFrame={lf}
				lookX={lookX}
			/>
		</div>
	);
};

export const StampBadge: React.FC<{text: string; color?: string; lf: number; top?: number}> = ({
	text,
	color = CORAL,
	lf,
	top = 150,
}) => {
	const p = easeAt(lf, 2, 9, 'elasticPop');
	return (
		<div
			style={{
				position: 'absolute',
				top,
				left: 60,
				right: 60,
				display: 'flex',
				justifyContent: 'center',
				opacity: p,
				transform: `scale(${0.7 + 0.3 * p}) rotate(-2deg)`,
			}}
		>
			<span
				style={{
					fontFamily,
					fontWeight: 800,
					fontSize: 34,
					letterSpacing: '0.08em',
					textTransform: 'uppercase',
					color: '#0f172a',
					background: color,
					padding: '8px 22px',
					borderRadius: 999,
					boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
				}}
			>
				{text}
			</span>
		</div>
	);
};

export const useSceneClock = (lf: number) => {
	const {fps} = useVideoConfig();
	const frame = useCurrentFrame();
	return {fps, frame, t: lf / fps};
};
