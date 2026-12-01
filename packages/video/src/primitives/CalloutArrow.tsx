import React from 'react';
import {easeAt} from '../motion/presets';
import {ACCENT, FONT} from '../scenes/shared';

export const CalloutArrow: React.FC<{
	fromX: number;
	fromY: number;
	toX: number;
	toY: number;
	label?: string;
	lf: number;
	startFrame?: number;
	color?: string;
}> = ({fromX, fromY, toX, toY, label, lf, startFrame = 6, color = ACCENT}) => {
	const p = easeAt(lf, startFrame, 12, 'smoothOut');
	const labelP = easeAt(lf, startFrame + 4, 9, 'elasticPop');
	const cx = (fromX + toX) / 2;
	const cy = Math.min(fromY, toY) - 65;
	const len = Math.max(40, Math.hypot(toX - fromX, toY - fromY) * 1.25);
	const ang = Math.atan2(toY - cy, toX - cx);
	const head = 18;

	return (
		<div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
			<svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
				<path
					d={`M ${fromX} ${fromY} Q ${cx} ${cy} ${toX} ${toY}`}
					fill="none"
					stroke={color}
					strokeWidth={6}
					strokeLinecap="round"
					strokeDasharray={len}
					strokeDashoffset={len * (1 - p)}
				/>
				{p > 0.7 && (
					<path
						d={`M ${toX - head * Math.cos(ang - 0.52)} ${toY - head * Math.sin(ang - 0.52)} L ${toX} ${toY} L ${toX - head * Math.cos(ang + 0.52)} ${toY - head * Math.sin(ang + 0.52)}`}
						fill="none"
						stroke={color}
						strokeWidth={6}
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				)}
			</svg>
			{label && (
				<div
					style={{
						position: 'absolute',
						left: Math.max(48, Math.min(720, fromX - 110)),
						top: Math.max(120, fromY - 56),
						padding: '8px 18px',
						borderRadius: 999,
						background: color,
						color: '#0f172a',
						fontFamily: FONT,
						fontSize: 26,
						fontWeight: 800,
						boxShadow: '0 10px 24px rgba(0,0,0,0.45)',
						opacity: labelP,
						transform: `scale(${0.75 + 0.25 * labelP})`,
					}}
				>
					{label}
				</div>
			)}
		</div>
	);
};
