import React from 'react';
import {random, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Emotion, MouthState, Pose} from '../types';
import {RigArms} from './Arms';
import {Effects2D} from './Effects2D';
import {RigFace} from './Face';
import {DEFAULT_HOST_STYLE, eyeExprForEmotion, mouthStateFromTalk, type HostStyle} from './types';

const OUTLINE = '#0f172a';

export const useBlink = (seed = 'host') => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const period = Math.round(fps * 3.1);
	const cycle = Math.floor(frame / period);
	const offset = Math.floor(random(`blink-${seed}${cycle}`) * (period - 8));
	const local = frame - cycle * period - offset;
	return local >= 0 && local < 4;
};

type Props = {
	width: number;
	emotion: Emotion;
	pose?: Pose;
	talk: number;
	mouthState?: MouthState;
	lineFrame: number;
	lookX?: number;
	lookY?: number;
	flipX?: boolean;
	styleConfig?: Partial<HostStyle>;
	seed?: string;
};

/**
 * Nhân vật người 2D cách điệu thuần SVG Rig có khớp chuyển động (Remotion + GSAP-ready).
 */
export const HumanCharacter: React.FC<Props> = ({
	width,
	emotion,
	pose = 'idle',
	talk,
	mouthState,
	lineFrame,
	lookX = 0,
	lookY = 0,
	flipX = false,
	styleConfig,
	seed = 'host',
}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	const blinking = useBlink(seed);
	const s: HostStyle = {...DEFAULT_HOST_STYLE, ...styleConfig};

	const breathe = Math.sin((t * 2 * Math.PI) / 2.6);
	const pulse = lineFrame < 10 ? Math.sin((lineFrame / 10) * Math.PI) * 0.04 : 0;
	let bodyY = breathe * 4 - talk * 7;
	let headTilt = Math.sin(t * 2.1) * 2 + (pose === 'think' ? -6 : pose === 'shock' ? -4 : 0);
	let scale = 1 + pulse;

	if (emotion === 'ngacnhien' && lineFrame < 14) bodyY -= Math.sin((lineFrame / 14) * Math.PI) * 28;
	if (emotion === 'buon') {
		bodyY += 10;
		headTilt -= 5;
		scale *= 0.98;
	}

	const eyeExpr = eyeExprForEmotion(emotion, pose, blinking);
	const mouth = mouthStateFromTalk(talk, mouthState);
	const height = (width * 520) / 420;

	return (
		<svg
			viewBox="0 0 420 520"
			width={width}
			height={height}
			style={{
				display: 'block',
				overflow: 'visible',
				transform: `translateY(${bodyY}px) scale(${scale}, ${scale * (1 + breathe * 0.01)})`,
				transformOrigin: '50% 100%',
				filter: 'drop-shadow(0 20px 28px rgba(0,0,0,0.45))',
			}}
		>
			<g transform={flipX ? 'translate(420, 0) scale(-1, 1)' : undefined}>
				{/* Cổ */}
				<rect x={190} y={222} width={40} height={42} rx={14} fill={s.skinShadow} stroke={OUTLINE} strokeWidth={4} />

				{/* Thân áo Hoodie Gen Z */}
				<g>
					<path
						d="M 134 268 Q 210 246 286 268 L 304 452 Q 210 472 116 452 Z"
						fill={s.hoodieColor}
						stroke={OUTLINE}
						strokeWidth={4.5}
						strokeLinejoin="round"
					/>
					{/* Bóng áo & túi trước */}
					<path d="M 152 368 L 268 368 L 278 424 Q 210 434 142 424 Z" fill={s.hoodieShadow} stroke={OUTLINE} strokeWidth={3.5} strokeLinejoin="round" />
					{/* Cổ áo & dây hoodie */}
					<path d="M 156 262 Q 210 296 264 262 Q 210 240 156 262 Z" fill={s.hoodieShadow} stroke={OUTLINE} strokeWidth={4} />
					<line x1={194} y1={280} x2={190} y2={334} stroke={s.accentColor} strokeWidth={5} strokeLinecap="round" />
					<line x1={226} y1={280} x2={230} y2={334} stroke={s.accentColor} strokeWidth={5} strokeLinecap="round" />
					<circle cx={190} cy={336} r={4} fill={s.accentColor} />
					<circle cx={230} cy={336} r={4} fill={s.accentColor} />
				</g>

				{/* Tai nghe đeo cổ tạo chất Gen Z */}
				<path d="M 166 254 Q 210 284 254 254" stroke="#64748b" strokeWidth={7} fill="none" strokeLinecap="round" />
				<rect x={156} y={248} width={16} height={24} rx={7} fill="#0f172a" stroke={s.accentColor} strokeWidth={2.5} />
				<rect x={248} y={248} width={16} height={24} rx={7} fill="#0f172a" stroke={s.accentColor} strokeWidth={2.5} />

				{/* Đầu + Tóc + Mặt */}
				<g transform={`rotate(${headTilt} 210 220)`}>
					{/* Tóc sau */}
					<path d="M 130 148 Q 124 80 210 72 Q 296 80 290 148 L 284 185 L 136 185 Z" fill={s.hairColor} stroke={OUTLINE} strokeWidth={4} />
					{/* Tai */}
					<circle cx={136} cy={164} r={16} fill={s.skinShadow} stroke={OUTLINE} strokeWidth={4} />
					<circle cx={284} cy={164} r={16} fill={s.skinShadow} stroke={OUTLINE} strokeWidth={4} />
					{/* Khuôn mặt */}
					<path
						d="M 138 144 Q 138 88 210 88 Q 282 88 282 144 Q 282 224 210 232 Q 138 224 138 144 Z"
						fill={s.skinColor}
						stroke={OUTLINE}
						strokeWidth={4.5}
					/>
					{/* Khuôn mặt biểu cảm */}
					<RigFace eyeExpr={eyeExpr} mouth={mouth} emotion={emotion} lookX={lookX} lookY={lookY} eyeColor={s.eyeColor} />

					{/* Tóc mái layer phía trước */}
					<path
						d="M 134 132 Q 142 66 214 66 Q 286 68 288 134 Q 266 106 238 118 Q 222 98 196 120 Q 174 102 156 122 Z"
						fill={s.hairColor}
						stroke={OUTLINE}
						strokeWidth={4}
						strokeLinejoin="round"
					/>
					{/* Sợi highlight tóc */}
					<path d="M 176 86 Q 212 74 248 88" stroke={s.hairHighlight} strokeWidth={5} strokeLinecap="round" fill="none" />
				</g>

				{/* Cánh tay khớp động theo pose */}
				<RigArms pose={pose} style={s} t={t} />
			</g>

			{/* Hiệu ứng 2D comic (không lật theo flipX để dấu ?/! luôn đúng chiều) */}
			<Effects2D emotion={emotion} pose={pose} t={t} />
		</svg>
	);
};
