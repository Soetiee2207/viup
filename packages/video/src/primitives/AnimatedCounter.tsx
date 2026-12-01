import React from 'react';
import {easeAt} from '../motion/presets';
import {ACCENT, FONT} from '../scenes/shared';

export const AnimatedCounter: React.FC<{
	value: number;
	lf: number;
	startFrame?: number;
	durationFrames?: number;
	prefix?: string;
	suffix?: string;
	fontSize?: number;
	color?: string;
	style?: React.CSSProperties;
}> = ({
	value,
	lf,
	startFrame = 2,
	durationFrames = 18,
	prefix = '',
	suffix = '',
	fontSize = 148,
	color = ACCENT,
	style,
}) => {
	const p = easeAt(lf, startFrame, durationFrames, 'smoothOut');
	const donePop = lf >= startFrame + durationFrames ? easeAt(lf, startFrame + durationFrames, 6, 'elasticPop') : 0;
	const current = value * p;
	const formatted = Number.isInteger(value)
		? Math.round(current).toLocaleString('vi-VN')
		: current.toLocaleString('vi-VN', {minimumFractionDigits: 1, maximumFractionDigits: 1});
	const popScale = 1 + Math.sin(donePop * Math.PI) * 0.05;

	return (
		<div
			style={{
				fontFamily: FONT,
				fontSize,
				fontWeight: 800,
				color,
				fontVariantNumeric: 'tabular-nums',
				lineHeight: 1.05,
				transform: `scale(${(0.84 + 0.16 * p) * popScale})`,
				textShadow: `0 10px 30px ${color}44`,
				...style,
			}}
		>
			{prefix}
			{formatted}
			{suffix}
		</div>
	);
};
