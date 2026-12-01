import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ACCENT, CORAL, CYAN, EMERALD} from '../scenes/shared';
import type {BeatLighting, Mood, SceneArchetype} from '../types';

const MOOD_GLOW: Record<Mood, string> = {
	mystery: CYAN,
	curious: ACCENT,
	eerie: '#94a3b8',
	funny: EMERALD,
	mindblown: CORAL,
};

/**
 * Layer ánh sáng động 2D: phản ứng theo nhịp giọng nói (`talk`), mood, twist rim light và spotlight quét.
 */
export const DynamicLighting: React.FC<{
	mood: Mood;
	scene: SceneArchetype;
	talk: number;
	lf: number;
	len: number;
	lighting?: BeatLighting;
}> = ({mood, scene, talk, lf, len, lighting}) => {
	const isTwist = scene === 'mind-blown' || scene === 'hook-slam';
	const glowColor = lighting?.accent ?? (isTwist ? CORAL : MOOD_GLOW[mood]);
	const pulse = Math.min(0.32, 0.08 + talk * 0.24);
	const progress = len > 0 ? Math.min(1, lf / len) : 0;
	const sweepX = 20 + progress * 60;
	const showSpotlight = lighting?.spotlight ?? (scene === 'spotlight-redact' || scene === 'evidence-board' || scene === 'object-spotlight');
	const showRim = lighting?.rim ?? (isTwist || mood === 'eerie');

	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			{/* Voice-reactive ambient bloom */}
			<AbsoluteFill
				style={{
					background: `radial-gradient(circle at 50% 42%, ${glowColor} 0%, transparent 58%)`,
					opacity: pulse,
					mixBlendMode: 'screen',
				}}
			/>

			{/* Sweeping spotlight beam */}
			{showSpotlight && (
				<AbsoluteFill
					style={{
						background: `radial-gradient(ellipse 46% 52% at ${sweepX}% 38%, rgba(255,255,255,0.12) 0%, transparent 72%)`,
						mixBlendMode: 'screen',
					}}
				/>
			)}

			{/* Dramatic rim & vignette for twist / eerie */}
			{showRim && (
				<AbsoluteFill
					style={{
						boxShadow: `inset 0 0 110px ${isTwist ? 'rgba(251,113,133,0.34)' : 'rgba(56,189,248,0.22)'}`,
						border: `2px solid ${glowColor}22`,
					}}
				/>
			)}
		</AbsoluteFill>
	);
};
