import React from 'react';
import {easeAt, staggerAt} from '../motion/presets';
import {AnimatedCounter, GlassCard} from '../primitives';
import {ACCENT, CornerHost, CYAN, EMERALD, StampBadge, type SceneComponentProps} from './shared';

export const StatRevealScene: React.FC<SceneComponentProps> = ({scene, talk, mouthState, lf}) => {
	const stat = scene.visualData?.stat ?? {value: 85, suffix: '%', unit: 'tỉ lệ đáng kinh ngạc'};
	const bars = stat.bars ?? [];
	const maxBar = Math.max(1, ...bars.map((b) => b.value));
	const cueFrames = scene.cueFrames;

	return (
		<>
			<GlassCard
				mood={scene.mood}
				accentColor={ACCENT}
				style={{
					position: 'absolute',
					left: 70,
					top: 260,
					width: 940,
					minHeight: 560,
					padding: '44px 48px',
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
				}}
			>
				<AnimatedCounter value={stat.value} lf={lf} startFrame={2} durationFrames={18} suffix={stat.suffix ?? ''} fontSize={148} color={ACCENT} />
				{stat.unit && (
					<div style={{fontSize: 36, fontWeight: 700, color: '#e2e8f0', marginTop: 12, textAlign: 'center'}}>
						{stat.unit}
					</div>
				)}
				{bars.length > 0 && (
					<div style={{width: '100%', marginTop: 38, display: 'flex', flexDirection: 'column', gap: 18}}>
						{bars.slice(0, 4).map((b, i) => {
							const startF = cueFrames?.[i];
							const p = startF !== undefined ? easeAt(lf, startF, 12, 'smoothOut') : staggerAt(lf, i, 6, 4, 14, 'smoothOut');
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
			</GlassCard>
			<StampBadge text={scene.visualData?.badge || scene.label || 'SỐ LIỆU THỰC TẾ'} color={EMERALD} lf={lf} top={155} />
			<CornerHost scene={scene} talk={talk} mouthState={mouthState} lf={lf} pose="point" size={300} left={28} top={855} />
		</>
	);
};
