import React from 'react';
import {easeAt} from '../motion/presets';
import {HumanCharacter} from '../rig';
import {ACCENT, CORAL, displayText, type SceneComponentProps} from './shared';

export const MindBlownScene: React.FC<SceneComponentProps> = ({scene, talk, mouthState, lf}) => {
	const pop = easeAt(lf, 0, 8, 'elasticPop');
	const shakeX = lf < 12 ? Math.sin(lf * 22) * (12 - lf) * 1.6 : 0;
	const shakeY = lf < 12 ? Math.cos(lf * 19) * (12 - lf) * 1.2 : 0;

	return (
		<>
			{/* Vòng bùng nổ comic sau đầu nhân vật */}
			<div
				style={{
					position: 'absolute',
					left: '50%',
					top: 660,
					width: 820,
					height: 820,
					borderRadius: '50%',
					background: `radial-gradient(circle, ${ACCENT}55 0%, ${CORAL}22 45%, transparent 70%)`,
					transform: `translate(-50%, -50%) scale(${0.8 + 0.35 * pop})`,
				}}
			/>
			<div
				style={{
					position: 'absolute',
					left: 190 + shakeX,
					top: 410 + shakeY,
					transform: `scale(${0.9 + 0.14 * pop})`,
				}}
			>
				<HumanCharacter
					width={700}
					emotion="hoanghot"
					pose="mindblown"
					talk={talk}
					mouthState={mouthState}
					lineFrame={lf}
				/>
			</div>
			{scene.visualData?.badge && (
				<div
					style={{
						...displayText,
						position: 'absolute',
						top: 290,
						left: 80,
						right: 80,
						fontSize: 64,
						color: ACCENT,
						transform: `scale(${pop}) rotate(-2deg)`,
					}}
				>
					{scene.visualData.badge}
				</div>
			)}
		</>
	);
};
