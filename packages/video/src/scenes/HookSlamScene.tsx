import React from 'react';
import {easeAt} from '../motion/presets';
import {HumanCharacter} from '../rig';
import {ACCENT, CORAL, displayText, type SceneComponentProps} from './shared';

export const HookSlamScene: React.FC<SceneComponentProps> = ({scene, talk, mouthState, lf}) => {
	const slam = easeAt(lf, 0, 10, 'elasticPop');
	const glitchShift = lf < 8 ? Math.sin(lf * 9) * (8 - lf) * 2.2 : 0;
	const badge = scene.visualData?.badge;

	return (
		<>
			{/* Quầng cảnh báo sau lưng nhân vật */}
			<div
				style={{
					position: 'absolute',
					left: 140,
					top: 390,
					width: 800,
					height: 800,
					borderRadius: '50%',
					background: `radial-gradient(circle, ${CORAL}44 0%, transparent 65%)`,
					transform: `scale(${0.7 + 0.35 * slam})`,
				}}
			/>
			{badge && (
				<div
					style={{
						...displayText,
						position: 'absolute',
						top: 455,
						left: 80,
						right: 110,
						fontSize: 44,
						color: ACCENT,
						transform: `translateX(${-glitchShift}px)`,
					}}
				>
					{badge}
				</div>
			)}
			{/* Nhân vật cận mặt gây chú ý */}
			<div
				style={{
					position: 'absolute',
					left: 220 + glitchShift,
					top: badge ? 515 : 445,
					transform: `scale(${0.86 + 0.14 * slam})`,
				}}
			>
				<HumanCharacter
					width={640}
					emotion={scene.emotion === 'binhthuong' ? 'ngacnhien' : scene.emotion}
					pose={scene.pose === 'idle' ? 'shock' : scene.pose}
					talk={talk}
					mouthState={mouthState}
					lineFrame={lf}
				/>
			</div>
		</>
	);
};
