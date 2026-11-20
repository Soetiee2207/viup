import React from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Bg, Emotion} from './types';

// Phong cách "phim giải thích": nền tối trầm, quầng sáng nhẹ, chuyển động chậm + hạt film. Không dùng màu kẹo ngọt.
// Bảng màu theo cảm xúc: [màu trên, màu dưới (tối), màu quầng sáng]
const PALETTE: Record<Emotion, [string, string, string]> = {
	vui: ['#173a37', '#08141a', '#4fb59a'],
	ngacnhien: ['#3a1f35', '#110b16', '#d0708a'],
	binhthuong: ['#18304f', '#0a1220', '#4f8fd0'],
	buon: ['#1f2533', '#0a0d14', '#7584a3'],
};

// Tâm của nền (nơi đặt vật chính)
const CX = 50;
const CY = 38;

const Base: React.FC<{colors: [string, string, string]; glow?: number; children?: React.ReactNode}> = ({colors: [a, b, c], glow = 0.35, children}) => {
	const alpha = Math.round(glow * 255)
		.toString(16)
		.padStart(2, '0');
	return (
		<AbsoluteFill style={{background: `linear-gradient(180deg, ${a} 0%, ${b} 100%)`}}>
			<AbsoluteFill style={{background: `radial-gradient(circle at ${CX}% ${CY}%, ${c}${alpha} 0%, transparent 55%)`}} />
			{children}
		</AbsoluteFill>
	);
};

// Quầng sáng + vài vệt sáng rất mờ quay chậm (thay cho tia sáng sặc sỡ)
const Burst: React.FC<{colors: [string, string, string]; seed: number}> = ({colors, seed}) => {
	const frame = useCurrentFrame();
	const angle = seed * 37 + frame * 0.15;
	return (
		<Base colors={colors} glow={0.45}>
			<AbsoluteFill
				style={{
					background: `repeating-conic-gradient(from ${angle}deg at ${CX}% ${CY}%, rgba(255,255,255,0.045) 0deg 6deg, transparent 6deg 30deg)`,
					maskImage: `radial-gradient(circle at ${CX}% ${CY}%, black 0%, transparent 70%)`,
				}}
			/>
		</Base>
	);
};

// Nhấn mạnh: các vạch mảnh lao ra từ tâm
const SpeedLines: React.FC<{colors: [string, string, string]; seed: number}> = ({colors, seed}) => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const cx = (width * CX) / 100;
	const cy = (height * CY) / 100;
	const R = Math.hypot(width, height);
	const n = 40;
	return (
		<Base colors={colors} glow={0.4}>
			<svg width={width} height={height} style={{position: 'absolute'}}>
				{Array.from({length: n}, (_, i) => {
					const ang = ((i + random(`sl${seed}-${i}`)) / n) * Math.PI * 2;
					// Mỗi vạch trôi ra ngoài liên tục thay vì nhấp nháy
					const t = (frame * (0.012 + 0.01 * random(`slv${seed}-${i}`)) + random(`slp${seed}-${i}`)) % 1;
					const r1 = R * (0.18 + t * 0.6);
					const r2 = r1 + R * 0.12;
					const [dx, dy] = [Math.cos(ang), Math.sin(ang)];
					return (
						<line key={i} x1={cx + dx * r1} y1={cy + dy * r1} x2={cx + dx * r2} y2={cy + dy * r2} stroke="white" strokeWidth={2.5} opacity={0.18 * Math.sin(t * Math.PI)} />
					);
				})}
			</svg>
		</Base>
	);
};

// Bụi sáng li ti trôi chậm
const Bokeh: React.FC<{colors: [string, string, string]; seed: number}> = ({colors, seed}) => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const c = colors[2];
	return (
		<Base colors={colors}>
			{Array.from({length: 26}, (_, i) => {
				const r = 4 + random(`br${seed}-${i}`) * 14;
				const speed = 0.2 + random(`bv${seed}-${i}`) * 0.5;
				const x = random(`bx${seed}-${i}`) * width + Math.sin(frame / 60 + i) * 20;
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
							opacity: 0.15 + random(`bo${seed}-${i}`) * 0.35,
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
		<Base colors={colors} glow={0.2}>
			<svg width={width} height={height} style={{position: 'absolute'}}>
				{Array.from({length: 50}, (_, i) => {
					const x = random(`gx${seed}-${i}`) * (width + 200);
					const len = 50 + random(`gl${seed}-${i}`) * 60;
					const y = ((random(`gy${seed}-${i}`) * height + frame * 30) % (height + 100)) - 100;
					return <line key={i} x1={x} y1={y} x2={x - len * 0.15} y2={y + len} stroke={colors[2]} strokeWidth={2} strokeLinecap="round" opacity={0.3} />;
				})}
			</svg>
		</Base>
	);
};

// Hạt film + tối 4 góc, phủ lên mọi nền cho cảm giác "điện ảnh"
const Grain: React.FC = () => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	return (
		<>
			<svg width={width} height={height} style={{position: 'absolute', opacity: 0.09, mixBlendMode: 'overlay'}}>
				<filter id="grain">
					<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={Math.floor(frame / 2) % 8} />
				</filter>
				<rect width="100%" height="100%" filter="url(#grain)" />
			</svg>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, transparent 50%, rgba(0,0,0,0.5) 100%)'}} />
		</>
	);
};

export const Background: React.FC<{kind: Bg; emotion: Emotion; seed: number}> = ({kind, emotion, seed}) => {
	// Nền buồn luôn tối; các nền khác dùng màu theo cảm xúc
	const colors = kind === 'gloom' ? PALETTE.buon : PALETTE[emotion === 'buon' ? 'binhthuong' : emotion];
	const Comp = {burst: Burst, speedlines: SpeedLines, bokeh: Bokeh, gloom: Gloom}[kind];
	return (
		<AbsoluteFill>
			<Comp colors={colors} seed={seed} />
			<Grain />
		</AbsoluteFill>
	);
};
