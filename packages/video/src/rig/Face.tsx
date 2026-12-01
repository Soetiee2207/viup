import React from 'react';
import type {Emotion, MouthState} from '../types';
import type {EyeExpression} from './types';

const OUTLINE = '#0f172a';

type EyeProps = {
	cx: number;
	cy: number;
	expr: EyeExpression;
	lookX: number;
	lookY: number;
	side: 'left' | 'right';
	eyeColor: string;
	emotion: Emotion;
};

const SingleEye: React.FC<EyeProps> = ({cx, cy, expr, lookX, lookY, side, eyeColor, emotion}) => {
	const browY =
		expr === 'surprised'
			? cy - 26
			: expr === 'skeptical'
				? side === 'left'
					? cy - 24
					: cy - 15
				: emotion === 'buon'
					? cy - 16
					: cy - 20;
	const browRot =
		expr === 'skeptical'
			? side === 'left'
				? -14
				: 10
			: emotion === 'buon'
				? side === 'left'
					? -14
					: 14
				: expr === 'surprised'
					? side === 'left'
						? -8
						: 8
					: 0;

	return (
		<g>
			{/* Lông mày */}
			<path
				d={`M ${cx - 15} ${browY} Q ${cx} ${browY - 5} ${cx + 15} ${browY}`}
				stroke={OUTLINE}
				strokeWidth={4.5}
				strokeLinecap="round"
				fill="none"
				transform={`rotate(${browRot} ${cx} ${browY})`}
			/>
			{expr === 'closed' && (
				<path d={`M ${cx - 13} ${cy + 1} Q ${cx} ${cy + 8} ${cx + 13} ${cy + 1}`} stroke={OUTLINE} strokeWidth={4} strokeLinecap="round" fill="none" />
			)}
			{expr === 'x-eyes' && (
				<g stroke={OUTLINE} strokeWidth={4.2} strokeLinecap="round">
					<line x1={cx - 10} y1={cy - 10} x2={cx + 10} y2={cy + 10} />
					<line x1={cx + 10} y1={cy - 10} x2={cx - 10} y2={cy + 10} />
				</g>
			)}
			{expr !== 'closed' && expr !== 'x-eyes' && (
				<g>
					{/* Tròng trắng */}
					<ellipse
						cx={cx}
						cy={cy}
						rx={expr === 'surprised' ? 14 : 13}
						ry={expr === 'surprised' ? 17 : expr === 'skeptical' && side === 'right' ? 10 : 14}
						fill="#ffffff"
						stroke={OUTLINE}
						strokeWidth={3}
					/>
					{/* Con ngươi liếc nhìn */}
					<circle
						cx={cx + lookX * 4}
						cy={cy + lookY * 3}
						r={expr === 'surprised' ? 5.2 : 6.8}
						fill={eyeColor}
					/>
					{/* Điểm sáng mắt */}
					<circle cx={cx + lookX * 4 - 2.2} cy={cy + lookY * 3 - 2.5} r={2.3} fill="#ffffff" />
					{expr === 'sparkle' && (
						<circle cx={cx + lookX * 4 + 2.5} cy={cy + lookY * 3 + 2.2} r={1.3} fill="#ffffff" />
					)}
					{expr === 'skeptical' && side === 'right' && (
						<line x1={cx - 14} y1={cy - 4} x2={cx + 14} y2={cy - 4} stroke={OUTLINE} strokeWidth={3.5} strokeLinecap="round" />
					)}
				</g>
			)}
		</g>
	);
};

export const RigFace: React.FC<{
	eyeExpr: EyeExpression;
	mouth: MouthState;
	emotion: Emotion;
	lookX: number;
	lookY: number;
	eyeColor: string;
}> = ({eyeExpr, mouth, emotion, lookX, lookY, eyeColor}) => {
	// 6 hình miệng viseme dựa theo mouthState + emotion
	let mouthEl: React.ReactNode;
	if (mouth === 'closed') {
		if (emotion === 'ngacnhien' || emotion === 'hoanghot') {
			mouthEl = <ellipse cx={210} cy={198} rx={7} ry={9} fill={OUTLINE} />;
		} else if (emotion === 'buon') {
			mouthEl = <path d="M 192 202 Q 210 192 228 202" stroke={OUTLINE} strokeWidth={4} strokeLinecap="round" fill="none" />;
		} else if (emotion === 'nghingo') {
			mouthEl = <path d="M 193 198 Q 210 201 227 194" stroke={OUTLINE} strokeWidth={4} strokeLinecap="round" fill="none" />;
		} else {
			mouthEl = <path d="M 190 195 Q 210 208 230 195" stroke={OUTLINE} strokeWidth={4.2} strokeLinecap="round" fill="none" />;
		}
	} else {
		const rx = mouth === 'small' ? 11 : mouth === 'medium' ? 16 : 21;
		const ry = mouth === 'small' ? 7 : mouth === 'medium' ? 13 : 18;
		mouthEl = (
			<g>
				<ellipse cx={210} cy={198} rx={rx} ry={ry} fill="#7f1d1d" stroke={OUTLINE} strokeWidth={3.2} />
				{/* Răng trên & lưỡi */}
				{ry >= 10 && <path d={`M ${210 - rx + 4} ${198 - ry + 3} L ${210 + rx - 4} ${198 - ry + 3}`} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />}
				<ellipse cx={210} cy={198 + ry * 0.45} rx={rx * 0.55} ry={ry * 0.35} fill="#fb7185" />
			</g>
		);
	}

	return (
		<g>
			{/* Má hồng nhẹ */}
			<ellipse cx={166} cy={176} rx={11} ry={6} fill="#f43f5e" opacity={0.18} />
			<ellipse cx={254} cy={176} rx={11} ry={6} fill="#f43f5e" opacity={0.18} />
			{/* Mũi tối giản */}
			<path d="M 207 166 Q 214 173 208 177" stroke="#d99a7c" strokeWidth={3} strokeLinecap="round" fill="none" />
			<SingleEye cx={180} cy={150} expr={eyeExpr} lookX={lookX} lookY={lookY} side="left" eyeColor={eyeColor} emotion={emotion} />
			<SingleEye cx={240} cy={150} expr={eyeExpr} lookX={lookX} lookY={lookY} side="right" eyeColor={eyeColor} emotion={emotion} />
			{mouthEl}
		</g>
	);
};
