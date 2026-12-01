import React from 'react';
import {easeAt} from '../motion/presets';
import {AnimatedCounter, GlassCard} from '../primitives';
import {ACCENT, CORAL, CornerHost, CYAN, EMERALD, FONT, StampBadge, type SceneComponentProps} from './shared';

export const MeterGaugeScene: React.FC<SceneComponentProps> = ({scene, talk, mouthState, lf}) => {
	const meter = scene.visualData?.meter ?? {
		label: scene.label || 'MỨC ĐỘ ẢNH HƯỞNG',
		value: 82,
		max: 100,
		unit: '%',
		levelText: 'MỨC CAO',
	};
	const max = Math.max(1, meter.max ?? 100);
	const ratio = Math.max(0, Math.min(1, meter.value / max));
	const p = easeAt(lf, 2, 20, 'smoothOut');
	const badgePop = easeAt(lf, 12, 9, 'elasticPop');

	const currentRatio = ratio * p;
	const angleDeg = -90 + currentRatio * 180;
	const levelColor = ratio >= 0.75 ? CORAL : ratio >= 0.45 ? ACCENT : EMERALD;

	// Bán kính đồng hồ SVG
	const cx = 420;
	const cy = 340;
	const r = 250;
	const arcLen = Math.PI * r;

	return (
		<>
			<GlassCard
				mood={scene.mood}
				accentColor={levelColor}
				style={{
					position: 'absolute',
					left: 70,
					top: 235,
					width: 940,
					height: 630,
					padding: '26px 48px',
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
				}}
			>
				<div style={{fontSize: 32, fontWeight: 700, color: '#cbd5e1', textAlign: 'center', marginTop: 8}}>
					{meter.label}
				</div>

				<svg width={840} height={360} viewBox="0 0 840 410" style={{marginTop: 4}}>
					<defs>
						<linearGradient id="meterGrad" x1="0%" y1="0%" x2="100%" y2="0%">
							<stop offset="0%" stopColor={EMERALD} />
							<stop offset="50%" stopColor={ACCENT} />
							<stop offset="100%" stopColor={CORAL} />
						</linearGradient>
					</defs>

					{/* Nền cung đo */}
					<path
						d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
						fill="none"
						stroke="rgba(148,163,184,0.22)"
						strokeWidth={42}
						strokeLinecap="round"
					/>

					{/* Cung đo sáng theo giá trị */}
					<path
						d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
						fill="none"
						stroke="url(#meterGrad)"
						strokeWidth={42}
						strokeLinecap="round"
						strokeDasharray={arcLen}
						strokeDashoffset={arcLen * (1 - currentRatio)}
					/>

					{/* Vạch chia độ */}
					{Array.from({length: 9}, (_, i) => {
						const a = ((-180 + i * 22.5) * Math.PI) / 180;
						const x1 = cx + Math.cos(a) * (r - 44);
						const y1 = cy + Math.sin(a) * (r - 44);
						const x2 = cx + Math.cos(a) * (r - 60);
						const y2 = cy + Math.sin(a) * (r - 60);
						return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#94a3b8" strokeWidth={4} strokeLinecap="round" />;
					})}

					{/* Kim đồng hồ */}
					<g transform={`translate(${cx}, ${cy}) rotate(${angleDeg})`}>
						<polygon points="-10,12 0,-215 10,12" fill="#ffffff" />
						<circle cx={0} cy={0} r={24} fill={levelColor} stroke="#0f172a" strokeWidth={6} />
					</g>
				</svg>

				<div style={{marginTop: -64, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
					<AnimatedCounter
						value={meter.value}
						lf={lf}
						startFrame={2}
						durationFrames={20}
						suffix={meter.unit ?? '%'}
						fontSize={106}
						color={levelColor}
					/>
					{meter.levelText && (
						<div
							style={{
								marginTop: 12,
								padding: '10px 28px',
								borderRadius: 999,
								background: `${levelColor}26`,
								border: `2px solid ${levelColor}`,
								color: levelColor,
								fontFamily: FONT,
								fontSize: 30,
								fontWeight: 800,
								letterSpacing: '0.06em',
								opacity: badgePop,
								transform: `scale(${0.8 + 0.2 * badgePop})`,
							}}
						>
							{meter.levelText}
						</div>
					)}
				</div>
			</GlassCard>
			<StampBadge text={scene.visualData?.badge || scene.label || 'ĐO LƯỜNG THỰC TẾ'} color={CYAN} lf={lf} top={145} />
			<CornerHost scene={scene} talk={talk} mouthState={mouthState} lf={lf} pose="think" size={290} left={24} top={875} />
		</>
	);
};
