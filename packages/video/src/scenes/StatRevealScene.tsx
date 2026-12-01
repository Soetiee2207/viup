import React from 'react';
import {easeAt, staggerAt} from '../motion/presets';
import {ACCENT, CornerHost, CYAN, EMERALD, FONT, StampBadge, type SceneComponentProps} from './shared';

export const StatRevealScene: React.FC<SceneComponentProps> = ({scene, talk, mouthState, lf}) => {
	const stat = scene.visualData?.stat ?? {value: 85, suffix: '%', unit: 'tỉ lệ đáng kinh ngạc'};
	const countP = easeAt(lf, 2, 18, 'smoothOut');
	const shownVal = Number.isInteger(stat.value)
		? Math.round(stat.value * countP).toLocaleString('vi-VN')
		: (stat.value * countP).toFixed(1);
	const bars = stat.bars ?? [];
	const maxBar = Math.max(1, ...bars.map((b) => b.value));

	return (
		<>
			<div
				style={{
					position: 'absolute',
					left: 70,
					top: 260,
					width: 940,
					minHeight: 560,
					borderRadius: 34,
					background: 'rgba(15, 23, 42, 0.85)',
					border: `3px solid ${ACCENT}55`,
					padding: '44px 48px',
					fontFamily: FONT,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
				}}
			>
				<div
					style={{
						fontSize: 150,
						fontWeight: 800,
						color: ACCENT,
						fontVariantNumeric: 'tabular-nums',
						lineHeight: 1.05,
						transform: `scale(${0.85 + 0.15 * countP})`,
					}}
				>
					{shownVal}
					{stat.suffix ?? ''}
				</div>
				{stat.unit && (
					<div style={{fontSize: 36, fontWeight: 700, color: '#e2e8f0', marginTop: 12, textAlign: 'center'}}>
						{stat.unit}
					</div>
				)}
				{bars.length > 0 && (
					<div style={{width: '100%', marginTop: 38, display: 'flex', flexDirection: 'column', gap: 18}}>
						{bars.slice(0, 4).map((b, i) => {
							const p = staggerAt(lf, i, 6, 4, 14, 'smoothOut');
							const wPct = Math.max(6, (b.value / maxBar) * 100 * p);
							const barColor = i === 0 ? ACCENT : i === 1 ? CYAN : EMERALD;
							return (
								<div key={i}>
									<div style={{display: 'flex', justifyContent: 'space-between', fontSize: 24, fontWeight: 700, color: '#cbd5e1', marginBottom: 6}}>
										<span>{b.label}</span>
										<span>{Math.round(b.value * p).toLocaleString('vi-VN')}</span>
									</div>
									<div style={{height: 22, borderRadius: 11, background: 'rgba(255,255,255,0.1)', overflow: 'hidden'}}>
										<div style={{width: `${wPct}%`, height: '100%', borderRadius: 11, background: barColor}} />
									</div>
								</div>
							);
						})}
					</div>
				)}
			</div>
			<StampBadge text={scene.visualData?.badge || scene.label || 'SỐ LIỆU THỰC TẾ'} color={EMERALD} lf={lf} top={155} />
			<CornerHost scene={scene} talk={talk} mouthState={mouthState} lf={lf} pose="point" size={300} left={28} top={855} />
		</>
	);
};
