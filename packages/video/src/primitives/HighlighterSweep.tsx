import React from 'react';
import {easeAt} from '../motion/presets';
import {ACCENT} from '../scenes/shared';

export const HighlighterSweep: React.FC<{
	children: React.ReactNode;
	lf: number;
	startFrame?: number;
	durationFrames?: number;
	color?: string;
	textColor?: string;
}> = ({children, lf, startFrame = 4, durationFrames = 10, color = ACCENT, textColor = '#0f172a'}) => {
	const p = easeAt(lf, startFrame, durationFrames, 'whip');
	return (
		<span style={{position: 'relative', display: 'inline-block', padding: '0 10px', borderRadius: 10}}>
			<span
				style={{
					position: 'absolute',
					inset: 0,
					borderRadius: 10,
					background: color,
					transformOrigin: 'left center',
					transform: `scaleX(${p})`,
				}}
			/>
			<span style={{position: 'relative', color: p > 0.45 ? textColor : '#ffffff'}}>{children}</span>
		</span>
	);
};
