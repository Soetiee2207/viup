import React from 'react';
import {easeAt} from '../motion/presets';
import {CORAL} from '../scenes/shared';

export const RedThreadPath: React.FC<{
	x1: number;
	y1: number;
	x2: number;
	y2: number;
	lf: number;
	startFrame?: number;
	durationFrames?: number;
	color?: string;
	strokeWidth?: number;
	curved?: boolean;
	arrow?: boolean;
}> = ({
	x1,
	y1,
	x2,
	y2,
	lf,
	startFrame = 4,
	durationFrames = 14,
	color = CORAL,
	strokeWidth = 5,
	curved = false,
	arrow = false,
}) => {
	const p = easeAt(lf, startFrame, durationFrames, 'smoothOut');
	const mx = (x1 + x2) / 2;
	const my = (y1 + y2) / 2 - Math.min(80, Math.hypot(x2 - x1, y2 - y1) * 0.18);
	const d = curved ? `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}` : `M ${x1} ${y1} L ${x2} ${y2}`;
	const approxLen = Math.max(10, Math.hypot(x2 - x1, y2 - y1) * (curved ? 1.18 : 1));
	const ang = Math.atan2(y2 - (curved ? my : y1), x2 - (curved ? mx : x1));
	const head = 16;

	return (
		<g>
			<path
				d={d}
				fill="none"
				stroke={color}
				strokeWidth={strokeWidth}
				strokeLinecap="round"
				strokeDasharray={approxLen}
				strokeDashoffset={approxLen * (1 - p)}
			/>
			{arrow && p > 0.72 && (
				<path
					d={`M ${x2 - head * Math.cos(ang - 0.5)} ${y2 - head * Math.sin(ang - 0.5)} L ${x2} ${y2} L ${x2 - head * Math.cos(ang + 0.5)} ${y2 - head * Math.sin(ang + 0.5)}`}
					fill="none"
					stroke={color}
					strokeWidth={strokeWidth}
					strokeLinecap="round"
					strokeLinejoin="round"
					opacity={Math.min(1, (p - 0.72) / 0.25)}
				/>
			)}
		</g>
	);
};
