import React from 'react';
import {easeAt} from '../motion/presets';
import {CORAL, CornerHost, CYAN, FONT, StampBadge, type SceneComponentProps} from './shared';

export const MapPinScene: React.FC<SceneComponentProps> = ({scene, talk, mouthState, lf}) => {
	const zoom = easeAt(lf, 0, 14, 'smoothOut');
	const pinPop = easeAt(lf, 5, 10, 'elasticPop');
	const radar = (lf % 28) / 28;
	const location = scene.visualData?.location || scene.label || 'TỌA ĐỘ BÍ ẨN';
	const coords = scene.visualData?.coords || '29.9792° N, 31.1342° E';

	return (
		<>
			<div
				style={{
					position: 'absolute',
					left: 70,
					top: 250,
					width: 940,
					height: 700,
					borderRadius: 34,
					overflow: 'hidden',
					background: '#0b192c',
					border: `3px solid ${CYAN}55`,
					boxShadow: '0 24px 60px rgba(0,0,0,0.55)',
				}}
			>
				<svg width={940} height={700} style={{transform: `scale(${1 + zoom * 0.14})`}}>
					{/* Lưới kinh vĩ tuyến 2D */}
					{Array.from({length: 10}, (_, i) => (
						<line key={`v${i}`} x1={i * 100} y1={0} x2={i * 100} y2={700} stroke={CYAN} strokeOpacity={0.14} strokeWidth={2} />
					))}
					{Array.from({length: 8}, (_, i) => (
						<line key={`h${i}`} x1={0} y1={i * 100} x2={940} y2={i * 100} stroke={CYAN} strokeOpacity={0.14} strokeWidth={2} />
					))}
					{/* Đường địa hình lục địa cách điệu */}
					<path
						d="M 80 180 Q 260 90 420 190 T 760 150 Q 860 280 790 440 Q 600 580 390 490 Q 170 530 110 360 Z"
						fill="#163554"
						stroke={CYAN}
						strokeOpacity={0.4}
						strokeWidth={3}
					/>
					{/* Sóng radar ping */}
					<circle cx={470} cy={320} r={30 + radar * 170} fill="none" stroke={CORAL} strokeWidth={4} opacity={1 - radar} />
					<circle cx={470} cy={320} r={20 + ((radar + 0.5) % 1) * 170} fill="none" stroke={CYAN} strokeWidth={3} opacity={1 - ((radar + 0.5) % 1)} />
					{/* Pin vị trí */}
					<g transform={`translate(470, ${320 - (1 - pinPop) * 80}) scale(${pinPop})`}>
						<path d="M 0 0 C -34 -38 -42 -78 0 -92 C 42 -78 34 -38 0 0 Z" fill={CORAL} stroke="#0f172a" strokeWidth={5} />
						<circle cx={0} cy={-56} r={14} fill="#ffffff" />
					</g>
				</svg>
				{/* Thanh tọa độ GPS */}
				<div
					style={{
						position: 'absolute',
						left: 36,
						right: 36,
						bottom: 28,
						padding: '16px 24px',
						borderRadius: 18,
						background: 'rgba(15, 23, 42, 0.88)',
						border: `2px solid ${CYAN}44`,
						fontFamily: FONT,
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
					}}
				>
					<span style={{fontSize: 32, fontWeight: 800, color: '#ffffff'}}>{location}</span>
					<span style={{fontSize: 26, fontWeight: 700, color: CYAN, fontVariantNumeric: 'tabular-nums'}}>{coords}</span>
				</div>
			</div>
			<StampBadge text={scene.visualData?.badge || scene.label || 'VỊ TRÍ TRÊN BẢN ĐỒ'} color={CYAN} lf={lf} top={145} />
			<CornerHost scene={scene} talk={talk} mouthState={mouthState} lf={lf} pose="point" size={300} left={28} top={855} />
		</>
	);
};
