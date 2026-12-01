import React from 'react';
import {AbsoluteFill} from 'remotion';

export const GlitchFrame: React.FC<{
	lf: number;
	active?: boolean;
	intensity?: number;
}> = ({lf, active = true, intensity = 1}) => {
	if (!active) return null;
	const burst = lf < 9 ? (9 - lf) / 9 : (lf % 37 < 3 ? 0.45 : 0);
	if (burst <= 0.02) return null;
	const shift = Math.sin(lf * 13) * 14 * burst * intensity;
	const bandY = ((lf * 137) % 1400) + 120;

	return (
		<AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
			{/* Scanlines nhẹ */}
			<AbsoluteFill
				style={{
					backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.04) 0px 2px, transparent 2px 6px)',
					opacity: 0.45 * burst,
				}}
			/>
			{/* Thanh nhiễu ngang RGB */}
			<div
				style={{
					position: 'absolute',
					left: 0,
					right: 0,
					top: bandY,
					height: 22,
					background: 'linear-gradient(90deg, rgba(56,189,248,0.28), rgba(251,113,133,0.28))',
					transform: `translateX(${shift}px)`,
					mixBlendMode: 'screen',
				}}
			/>
		</AbsoluteFill>
	);
};
