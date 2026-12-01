import React from 'react';
import type {Pose} from '../types';
import type {HostStyle} from './types';

const OUTLINE = '#0f172a';

type ArmsProps = {
	pose: Pose;
	style: HostStyle;
	t: number;
};

const Hand: React.FC<{cx: number; cy: number; skin: string; rotate?: number; finger?: 'point' | 'open' | 'fist'}> = ({
	cx,
	cy,
	skin,
	rotate = 0,
	finger = 'open',
}) => (
	<g transform={`translate(${cx}, ${cy}) rotate(${rotate})`}>
		<circle cx={0} cy={0} r={14} fill={skin} stroke={OUTLINE} strokeWidth={3.5} />
		{finger === 'point' && <rect x={-4} y={-28} width={8} height={20} rx={4} fill={skin} stroke={OUTLINE} strokeWidth={3.2} />}
		{finger === 'open' && (
			<>
				<rect x={-9} y={-22} width={6} height={14} rx={3} fill={skin} stroke={OUTLINE} strokeWidth={2.5} />
				<rect x={-1} y={-24} width={6} height={16} rx={3} fill={skin} stroke={OUTLINE} strokeWidth={2.5} />
				<rect x={7} y={-21} width={6} height={13} rx={3} fill={skin} stroke={OUTLINE} strokeWidth={2.5} />
			</>
		)}
	</g>
);

export const RigArms: React.FC<ArmsProps> = ({pose, style, t}) => {
	const sway = Math.sin(t * 2.4) * 3;
	const sleeve = style.hoodieColor;
	const skin = style.skinColor;

	if (pose === 'point') {
		return (
			<g>
				{/* Tay trái thả tự nhiên */}
				<path d="M 140 278 Q 108 335 122 385" stroke={OUTLINE} strokeWidth={40} strokeLinecap="round" fill="none" />
				<path d="M 140 278 Q 108 335 122 385" stroke={sleeve} strokeWidth={32} strokeLinecap="round" fill="none" />
				<Hand cx={122} cy={390} skin={skin} finger="fist" />

				{/* Tay phải giơ chỉ lên bảng/prop */}
				<g transform={`rotate(${sway} 280 278)`}>
					<path d="M 280 278 Q 338 250 364 196" stroke={OUTLINE} strokeWidth={40} strokeLinecap="round" fill="none" />
					<path d="M 280 278 Q 338 250 364 196" stroke={sleeve} strokeWidth={32} strokeLinecap="round" fill="none" />
					<Hand cx={368} cy={188} skin={skin} rotate={18} finger="point" />
				</g>
			</g>
		);
	}

	if (pose === 'think') {
		return (
			<g>
				{/* Tay trái khoanh ngang đỡ khuỷu tay */}
				<path d="M 140 278 Q 128 335 205 332" stroke={OUTLINE} strokeWidth={40} strokeLinecap="round" fill="none" />
				<path d="M 140 278 Q 128 335 205 332" stroke={sleeve} strokeWidth={32} strokeLinecap="round" fill="none" />
				{/* Tay phải chống cằm */}
				<path d="M 280 278 Q 312 318 232 232" stroke={OUTLINE} strokeWidth={38} strokeLinecap="round" fill="none" />
				<path d="M 280 278 Q 312 318 232 232" stroke={sleeve} strokeWidth={30} strokeLinecap="round" fill="none" />
				<Hand cx={224} cy={222} skin={skin} rotate={-25} finger="fist" />
			</g>
		);
	}

	if (pose === 'shock' || pose === 'mindblown') {
		const jitter = pose === 'mindblown' ? Math.sin(t * 18) * 3 : sway;
		return (
			<g transform={`translate(0, ${jitter})`}>
				<path d="M 140 278 Q 92 252 126 190" stroke={OUTLINE} strokeWidth={38} strokeLinecap="round" fill="none" />
				<path d="M 140 278 Q 92 252 126 190" stroke={sleeve} strokeWidth={30} strokeLinecap="round" fill="none" />
				<Hand cx={128} cy={180} skin={skin} rotate={-15} finger="open" />

				<path d="M 280 278 Q 328 252 294 190" stroke={OUTLINE} strokeWidth={38} strokeLinecap="round" fill="none" />
				<path d="M 280 278 Q 328 252 294 190" stroke={sleeve} strokeWidth={30} strokeLinecap="round" fill="none" />
				<Hand cx={292} cy={180} skin={skin} rotate={15} finger="open" />
			</g>
		);
	}

	if (pose === 'shrug') {
		return (
			<g transform={`translate(0, ${-Math.abs(sway)})`}>
				<path d="M 140 278 Q 90 315 86 254" stroke={OUTLINE} strokeWidth={38} strokeLinecap="round" fill="none" />
				<path d="M 140 278 Q 90 315 86 254" stroke={sleeve} strokeWidth={30} strokeLinecap="round" fill="none" />
				<Hand cx={84} cy={244} skin={skin} rotate={-20} finger="open" />

				<path d="M 280 278 Q 330 315 334 254" stroke={OUTLINE} strokeWidth={38} strokeLinecap="round" fill="none" />
				<path d="M 280 278 Q 330 315 334 254" stroke={sleeve} strokeWidth={30} strokeLinecap="round" fill="none" />
				<Hand cx={336} cy={244} skin={skin} rotate={20} finger="open" />
			</g>
		);
	}

	if (pose === 'whisper') {
		return (
			<g>
				<path d="M 140 278 Q 108 335 122 385" stroke={OUTLINE} strokeWidth={40} strokeLinecap="round" fill="none" />
				<path d="M 140 278 Q 108 335 122 385" stroke={sleeve} strokeWidth={32} strokeLinecap="round" fill="none" />
				<Hand cx={122} cy={390} skin={skin} finger="fist" />

				<path d="M 280 278 Q 305 258 242 208" stroke={OUTLINE} strokeWidth={38} strokeLinecap="round" fill="none" />
				<path d="M 280 278 Q 305 258 242 208" stroke={sleeve} strokeWidth={30} strokeLinecap="round" fill="none" />
				<Hand cx={236} cy={204} skin={skin} rotate={-10} finger="open" />
			</g>
		);
	}

	if (pose === 'hold-prop') {
		return (
			<g>
				<path d="M 140 278 Q 108 335 122 385" stroke={OUTLINE} strokeWidth={40} strokeLinecap="round" fill="none" />
				<path d="M 140 278 Q 108 335 122 385" stroke={sleeve} strokeWidth={32} strokeLinecap="round" fill="none" />
				<Hand cx={122} cy={390} skin={skin} finger="fist" />

				<g transform={`rotate(${sway * 0.8} 280 278)`}>
					<path d="M 280 278 Q 332 308 358 260" stroke={OUTLINE} strokeWidth={38} strokeLinecap="round" fill="none" />
					<path d="M 280 278 Q 332 308 358 260" stroke={sleeve} strokeWidth={30} strokeLinecap="round" fill="none" />
					{/* Kính lúp thám tử 2D */}
					<line x1={358} y1={256} x2={374} y2={222} stroke="#78350f" strokeWidth={8} strokeLinecap="round" />
					<circle cx={384} cy={200} r={24} fill="rgba(125,211,252,0.35)" stroke="#0f172a" strokeWidth={5} />
					<path d="M 374 190 Q 382 184 392 188" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" fill="none" />
					<Hand cx={358} cy={258} skin={skin} finger="fist" />
				</g>
			</g>
		);
	}

	// idle: hai tay thả tự nhiên có nhịp đung đưa nhẹ
	return (
		<g>
			<g transform={`rotate(${sway * 0.6} 140 278)`}>
				<path d="M 140 278 Q 106 334 120 386" stroke={OUTLINE} strokeWidth={40} strokeLinecap="round" fill="none" />
				<path d="M 140 278 Q 106 334 120 386" stroke={sleeve} strokeWidth={32} strokeLinecap="round" fill="none" />
				<Hand cx={120} cy={392} skin={skin} finger="fist" />
			</g>
			<g transform={`rotate(${-sway * 0.6} 280 278)`}>
				<path d="M 280 278 Q 314 334 300 386" stroke={OUTLINE} strokeWidth={40} strokeLinecap="round" fill="none" />
				<path d="M 280 278 Q 314 334 300 386" stroke={sleeve} strokeWidth={32} strokeLinecap="round" fill="none" />
				<Hand cx={300} cy={392} skin={skin} finger="fist" />
			</g>
		</g>
	);
};
