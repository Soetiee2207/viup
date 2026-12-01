import React from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Bg, Emotion, Mood} from './types';

// Bảng màu theo Mood kể chuyện Gen Z: [top, bottom, accent-glow]
const MOOD_PALETTE: Record<Mood, [string, string, string]> = {
	mystery: ['#141b33', '#070a14', '#38bdf8'],
	curious: ['#142d3a', '#071019', '#f5b841'],
	eerie: ['#1a1626', '#06070d', '#94a3b8'],
	funny: ['#16342f', '#071316', '#34d399'],
	mindblown: ['#33142c', '#0b0612', '#fb7185'],
};

const CX = 50;
const CY = 38;

const Base: React.FC<{colors: [string, string, string]; glow?: number; children?: React.ReactNode}> = ({
	colors: [a, b, c],
	glow = 0.35,
	children,
}) => {
	const alpha = Math.round(glow * 255)
		.toString(16)
		.padStart(2, '0');
	return (
		<AbsoluteFill style={{background: `linear-gradient(180deg, ${a} 0%, ${b} 100%)`}}>
			<AbsoluteFill style={{background: `radial-gradient(circle at ${CX}% ${CY}%, ${c}${alpha} 0%, transparent 58%)`}} />
			{children}
		</AbsoluteFill>
	);
};

const Burst: React.FC<{colors: [string, string, string]; seed: number}> = ({colors, seed}) => {
	const frame = useCurrentFrame();
	const angle = seed * 37 + frame * 0.18;
	return (
		<Base colors={colors} glow={0.45}>
			<AbsoluteFill
				style={{
					background: `repeating-conic-gradient(from ${angle}deg at ${CX}% ${CY}%, rgba(255,255,255,0.045) 0deg 7deg, transparent 7deg 30deg)`,
					maskImage: `radial-gradient(circle at ${CX}% ${CY}%, black 0%, transparent 72%)`,
				}}
			/>
		</Base>
	);
};

const SpeedLines: React.FC<{colors: [string, string, string]; seed: number}> = ({colors, seed}) => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const cx = (width * CX) / 100;
	const cy = (height * CY) / 100;
	const R = Math.hypot(width, height);
	const n = 42;
	return (
		<Base colors={colors} glow={0.42}>
			<svg width={width} height={height} style={{position: 'absolute'}}>
				{Array.from({length: n}, (_, i) => {
					const ang = ((i + random(`sl${seed}-${i}`)) / n) * Math.PI * 2;
					const t = (frame * (0.015 + 0.01 * random(`slv${seed}-${i}`)) + random(`slp${seed}-${i}`)) % 1;
					const r1 = R * (0.16 + t * 0.62);
					const r2 = r1 + R * 0.12;
					const [dx, dy] = [Math.cos(ang), Math.sin(ang)];
					return (
						<line
							key={i}
							x1={cx + dx * r1}
							y1={cy + dy * r1}
							x2={cx + dx * r2}
							y2={cy + dy * r2}
							stroke="white"
							strokeWidth={2.5}
							opacity={0.2 * Math.sin(t * Math.PI)}
						/>
					);
				})}
			</svg>
		</Base>
	);
};

const Bokeh: React.FC<{colors: [string, string, string]; seed: number}> = ({colors, seed}) => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const c = colors[2];
	return (
		<Base colors={colors}>
			{Array.from({length: 24}, (_, i) => {
				const r = 4 + random(`br${seed}-${i}`) * 14;
				const speed = 0.25 + random(`bv${seed}-${i}`) * 0.5;
				const x = random(`bx${seed}-${i}`) * width + Math.sin(frame / 55 + i) * 20;
				const y = ((((random(`by${seed}-${i}`) * (height + 200) - frame * speed) % (height + 200)) + height + 200) % (height + 200)) - 100;
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: x - r,
							top: y - r,
							width: r * 2,
							height: r * 2,
							borderRadius: '50%',
							background: c,
							filter: `blur(${r * 0.6}px)`,
							opacity: 0.14 + random(`bo${seed}-${i}`) * 0.3,
						}}
					/>
				);
			})}
		</Base>
	);
};

const Gloom: React.FC<{colors: [string, string, string]; seed: number}> = ({colors, seed}) => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	return (
		<Base colors={colors} glow={0.22}>
			<svg width={width} height={height} style={{position: 'absolute'}}>
				{Array.from({length: 40}, (_, i) => {
					const x = random(`gx${seed}-${i}`) * (width + 200);
					const len = 50 + random(`gl${seed}-${i}`) * 60;
					const y = ((random(`gy${seed}-${i}`) * height + frame * 26) % (height + 100)) - 100;
					return <line key={i} x1={x} y1={y} x2={x - len * 0.15} y2={y + len} stroke={colors[2]} strokeWidth={2} strokeLinecap="round" opacity={0.24} />;
				})}
			</svg>
		</Base>
	);
};

const Grid: React.FC<{colors: [string, string, string]}> = ({colors}) => {
	const frame = useCurrentFrame();
	const shift = (frame * 0.8) % 80;
	return (
		<Base colors={colors} glow={0.3}>
			<AbsoluteFill
				style={{
					backgroundImage: `linear-gradient(${colors[2]}22 1px, transparent 1px), linear-gradient(90deg, ${colors[2]}22 1px, transparent 1px)`,
					backgroundSize: '80px 80px',
					backgroundPosition: `0px ${shift}px`,
				}}
			/>
		</Base>
	);
};

const Spotlight: React.FC<{colors: [string, string, string]}> = ({colors}) => (
	<Base colors={colors} glow={0.5}>
		<AbsoluteFill
			style={{
				background: `conic-gradient(from 165deg at 50% -10%, transparent 0deg, ${colors[2]}1f 18deg, transparent 36deg)`,
			}}
		/>
	</Base>
);

const TextureOverlay: React.FC = () => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	return (
		<>
			{/* Halftone dots nhẹ ở rìa */}
			<AbsoluteFill
				style={{
					backgroundImage: 'radial-gradient(rgba(255,255,255,0.06) 1.5px, transparent 1.5px)',
					backgroundSize: '28px 28px',
					opacity: 0.35,
				}}
			/>
			{/* Film grain nhẹ */}
			<svg width={width} height={height} style={{position: 'absolute', opacity: 0.07, mixBlendMode: 'overlay'}}>
				<filter id="grain">
					<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={Math.floor(frame / 2) % 8} />
				</filter>
				<rect width="100%" height="100%" filter="url(#grain)" />
			</svg>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, transparent 52%, rgba(0,0,0,0.55) 100%)'}} />
		</>
	);
};

export const Background: React.FC<{kind: Bg; mood?: Mood; emotion: Emotion; seed: number}> = ({
	kind,
	mood = 'mystery',
	emotion,
	seed,
}) => {
	const colors = emotion === 'buon' && kind === 'gloom' ? MOOD_PALETTE.eerie : MOOD_PALETTE[mood];
	return (
		<AbsoluteFill>
			{kind === 'burst' && <Burst colors={colors} seed={seed} />}
			{kind === 'speedlines' && <SpeedLines colors={colors} seed={seed} />}
			{kind === 'bokeh' && <Bokeh colors={colors} seed={seed} />}
			{kind === 'gloom' && <Gloom colors={colors} seed={seed} />}
			{kind === 'grid' && <Grid colors={colors} />}
			{kind === 'spotlight' && <Spotlight colors={colors} />}
			<TextureOverlay />
		</AbsoluteFill>
	);
};
