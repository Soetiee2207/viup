import React from 'react';
import {easeAt} from '../motion/presets';
import {ACCENT, CornerHost, CYAN, FONT, IconBadge, StampBadge, type SceneComponentProps} from './shared';

export const ObjectSpotlightScene: React.FC<SceneComponentProps> = ({scene, talk, mouthState, lf}) => {
	const pop = easeAt(lf, 1, 11, 'elasticPop');
	const arrowDraw = easeAt(lf, 6, 12, 'smoothOut');
	const main = scene.props[0];
	const secondary = scene.props[1];
	const floatY = Math.sin(lf * 0.1) * 10;

	return (
		<>
			{/* Vòng hào quang xoay nhẹ quanh vật thể */}
			<div
				style={{
					position: 'absolute',
					left: '50%',
					top: 560,
					width: 520,
					height: 520,
					borderRadius: '50%',
					border: `4px dashed ${ACCENT}66`,
					transform: `translate(-50%, -50%) rotate(${lf * 0.8}deg) scale(${0.75 + 0.25 * pop})`,
				}}
			/>
			<div
				style={{
					position: 'absolute',
					left: '50%',
					top: 560,
					width: 400,
					height: 400,
					borderRadius: '50%',
					background: `radial-gradient(circle, ${CYAN}33 0%, transparent 72%)`,
					transform: `translate(-50%, -50%) scale(${pop})`,
				}}
			/>

			{main ? (
				<div
					style={{
						position: 'absolute',
						left: '50%',
						top: 560 + floatY,
						transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * pop})`,
					}}
				>
					<IconBadge icon={main.icon} size={360} />
				</div>
			) : (
				<div
					style={{
						position: 'absolute',
						left: '50%',
						top: 560,
						transform: `translate(-50%, -50%) scale(${pop})`,
						fontFamily: FONT,
						fontSize: 64,
						fontWeight: 800,
						color: ACCENT,
					}}
				>
					{scene.label || 'CHI TIẾT QUAN TRỌNG'}
				</div>
			)}

			{secondary && (
				<div
					style={{
						position: 'absolute',
						right: 110,
						top: 320,
						transform: `scale(${0.7 + 0.3 * easeAt(lf, 5, 9, 'elasticPop')})`,
					}}
				>
					<IconBadge icon={secondary.icon} size={170} />
				</div>
			)}

			{/* Mũi tên chú thích vẽ tay */}
			<svg width={1080} height={900} style={{position: 'absolute', pointerEvents: 'none'}}>
				<path
					d="M 250 380 Q 340 310 420 400"
					fill="none"
					stroke={ACCENT}
					strokeWidth={6}
					strokeLinecap="round"
					strokeDasharray={240}
					strokeDashoffset={240 * (1 - arrowDraw)}
				/>
				{arrowDraw > 0.7 && <path d="M 404 398 L 424 404 L 420 382" fill="none" stroke={ACCENT} strokeWidth={6} strokeLinecap="round" />}
			</svg>

			{scene.visualData?.badge && <StampBadge text={scene.visualData.badge} color={ACCENT} lf={lf} top={155} />}
			<CornerHost scene={scene} talk={talk} mouthState={mouthState} lf={lf} pose="point" size={310} left={28} top={850} />
		</>
	);
};
