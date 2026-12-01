import React from 'react';
import {easeAt} from '../motion/presets';
import {HumanCharacter} from '../rig';
import {ACCENT, IconBadge, StampBadge, type SceneComponentProps} from './shared';

export const NarratorStageScene: React.FC<SceneComponentProps> = ({scene, talk, mouthState, lf}) => {
	const enter = easeAt(lf, 0, 11, 'smoothOut');
	const prop = scene.props[0];

	return (
		<>
			{/* Sân khấu spotlight 2D có chiều sâu */}
			<div
				style={{
					position: 'absolute',
					left: 140,
					top: 1020,
					width: 800,
					height: 120,
					borderRadius: '50%',
					background: `radial-gradient(ellipse, ${ACCENT}35 0%, transparent 72%)`,
				}}
			/>
			<div
				style={{
					position: 'absolute',
					left: prop ? 110 : 280,
					top: 450,
					transform: `translateY(${(1 - enter) * 45}px)`,
					opacity: enter,
				}}
			>
				<HumanCharacter
					width={520}
					emotion={scene.emotion}
					pose={scene.pose === 'idle' && prop ? 'point' : scene.pose}
					talk={talk}
					mouthState={mouthState}
					lineFrame={lf}
					lookX={prop ? 0.55 : 0}
				/>
			</div>
			{prop && (
				<div
					style={{
						position: 'absolute',
						left: 630,
						top: 450,
						padding: 28,
						borderRadius: 36,
						background: 'rgba(15, 23, 42, 0.72)',
						border: `3px solid ${ACCENT}66`,
						transform: `scale(${0.75 + 0.25 * easeAt(lf, 3, 10, 'elasticPop')})`,
					}}
				>
					<IconBadge icon={prop.icon} size={230} />
				</div>
			)}
			{scene.visualData?.badge && <StampBadge text={scene.visualData.badge} lf={lf} />}
		</>
	);
};
