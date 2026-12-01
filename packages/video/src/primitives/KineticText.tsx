import React from 'react';
import {easeAt, staggerAt} from '../motion/presets';
import {ACCENT, displayText} from '../scenes/shared';

export type KineticMode = 'slam' | 'word-stagger' | 'mask-rise' | 'type-glitch';

export const KineticText: React.FC<{
	text: string;
	lf: number;
	startFrame?: number;
	mode?: KineticMode;
	fontSize?: number;
	color?: string;
	accentColor?: string;
	style?: React.CSSProperties;
}> = ({
	text,
	lf,
	startFrame = 0,
	mode = 'slam',
	fontSize = 64,
	color = '#ffffff',
	accentColor = ACCENT,
	style,
}) => {
	// Tự co font theo độ dài chuỗi để tránh tràn khung 9:16
	const autoScale = text.length > 36 ? 0.72 : text.length > 24 ? 0.84 : 1;
	const finalSize = Math.round(fontSize * autoScale);

	if (mode === 'word-stagger') {
		const tokens = text.split(/\s+/).filter(Boolean);
		return (
			<div
				style={{
					...displayText,
					fontSize: finalSize,
					color,
					display: 'flex',
					flexWrap: 'wrap',
					justifyContent: 'center',
					columnGap: Math.round(finalSize * 0.28),
					rowGap: 6,
					...style,
				}}
			>
				{tokens.map((tok, i) => {
					const p = staggerAt(lf, i, startFrame, 2, 8, 'elasticPop');
					const isEmphasis = /\d|%/.test(tok) || (tok.length > 2 && tok === tok.toUpperCase());
					return (
						<span
							key={i}
							style={{
								display: 'inline-block',
								color: isEmphasis ? accentColor : color,
								opacity: p,
								transform: `translateY(${(1 - p) * 26}px) scale(${0.84 + 0.16 * p})`,
							}}
						>
							{tok}
						</span>
					);
				})}
			</div>
		);
	}

	if (mode === 'mask-rise') {
		const p = easeAt(lf, startFrame, 11, 'whip');
		return (
			<div style={{overflow: 'hidden', ...style}}>
				<div
					style={{
						...displayText,
						fontSize: finalSize,
						color,
						transform: `translateY(${(1 - p) * 110}%)`,
						opacity: Math.min(1, p * 1.6),
					}}
				>
					{text}
				</div>
			</div>
		);
	}

	if (mode === 'type-glitch') {
		const p = easeAt(lf, startFrame, 10, 'smoothOut');
		const visibleChars = Math.max(1, Math.round(text.length * Math.min(1, p * 1.15)));
		const glitchWindow = lf >= startFrame && lf < startFrame + 8;
		const jitterX = glitchWindow ? Math.sin(lf * 17) * (8 - (lf - startFrame)) * 1.4 : 0;
		return (
			<div
				style={{
					...displayText,
					fontSize: finalSize,
					color,
					transform: `translateX(${jitterX}px)`,
					textShadow: glitchWindow
						? `-4px 0 rgba(56,189,248,0.85), 4px 0 rgba(251,113,133,0.85), 0 6px 24px rgba(0,0,0,0.7)`
						: displayText.textShadow,
					...style,
				}}
			>
				{text.slice(0, visibleChars)}
				{p < 0.98 && <span style={{color: accentColor}}>|</span>}
			</div>
		);
	}

	// 'slam'
	const p = easeAt(lf, startFrame, 9, 'elasticPop');
	return (
		<div
			style={{
				...displayText,
				fontSize: finalSize,
				color,
				opacity: Math.min(1, p * 1.5),
				transform: `scale(${1.28 - 0.28 * p}) translateY(${(1 - p) * -18}px)`,
				...style,
			}}
		>
			{text}
		</div>
	);
};
