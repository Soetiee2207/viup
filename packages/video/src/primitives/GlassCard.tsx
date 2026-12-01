import React from 'react';
import {ACCENT, CORAL, CYAN, EMERALD, FONT} from '../scenes/shared';
import type {Mood} from '../types';

const MOOD_BORDER: Record<Mood, string> = {
	mystery: CYAN,
	curious: ACCENT,
	eerie: '#94a3b8',
	funny: EMERALD,
	mindblown: CORAL,
};

export const GlassCard: React.FC<{
	mood?: Mood;
	accentColor?: string;
	children: React.ReactNode;
	style?: React.CSSProperties;
}> = ({mood = 'mystery', accentColor, children, style}) => {
	const border = accentColor ?? MOOD_BORDER[mood];
	return (
		<div
			style={{
				borderRadius: 32,
				background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.9) 0%, rgba(9, 13, 26, 0.92) 100%)',
				border: `2.5px solid ${border}55`,
				boxShadow: `0 24px 64px rgba(0, 0, 0, 0.58), inset 0 1px 0 rgba(255, 255, 255, 0.1)`,
				fontFamily: FONT,
				...style,
			}}
		>
			{children}
		</div>
	);
};
