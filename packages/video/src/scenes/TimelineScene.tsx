import React from 'react';
import {easeAt, staggerAt} from '../motion/presets';
import {GlassCard} from '../primitives';
import {ACCENT, CornerHost, CYAN, FONT, StampBadge, type SceneComponentProps} from './shared';

export const TimelineScene: React.FC<SceneComponentProps> = ({scene, talk, mouthState, lf}) => {
	const items = scene.visualData?.cards?.length
		? scene.visualData.cards.slice(0, 4)
		: [
				{title: 'KHỞI ĐẦU', note: 'Sự việc bắt đầu xuất hiện'},
				{title: 'BIẾN CỐ', note: 'Bước ngoặt khó tin'},
				{title: 'HIỆN TẠI', note: 'Sự thật được hé lộ'},
			];
	const rail = easeAt(lf, 0, 16, 'smoothOut');
	const cueFrames = scene.cueFrames;

	return (
		<>
			<GlassCard
				mood={scene.mood}
				accentColor={CYAN}
				style={{
					position: 'absolute',
					left: 70,
					top: 250,
					width: 940,
					height: 720,
					padding: '44px 48px',
				}}
			>
				{/* Trục dọc timeline */}
				<div
					style={{
						position: 'absolute',
						left: 84,
						top: 64,
						width: 8,
						height: 580 * rail,
						borderRadius: 4,
						background: `linear-gradient(180deg, ${CYAN}, ${ACCENT})`,
					}}
				/>
				<div style={{display: 'flex', flexDirection: 'column', gap: 36, marginLeft: 70}}>
					{items.map((item, i) => {
						const startF = cueFrames?.[i];
						const p = startF !== undefined ? easeAt(lf, startF, 9, 'elasticPop') : staggerAt(lf, i, 3, 5, 10, 'elasticPop');
						return (
							<div
								key={i}
								style={{
									position: 'relative',
									background: 'rgba(30, 41, 59, 0.92)',
									border: `2px solid ${i === items.length - 1 ? ACCENT : 'rgba(148,163,184,0.3)'}`,
									borderRadius: 20,
									padding: '20px 26px',
									fontFamily: FONT,
									opacity: p,
									transform: `translateX(${(1 - p) * 60}px)`,
								}}
							>
								<div
									style={{
										position: 'absolute',
										left: -50,
										top: '50%',
										width: 26,
										height: 26,
										borderRadius: '50%',
										background: i === items.length - 1 ? ACCENT : CYAN,
										border: '4px solid #0f172a',
										transform: 'translateY(-50%)',
									}}
								/>
								<div style={{fontSize: 32, fontWeight: 800, color: ACCENT}}>{item.title}</div>
								{item.note && <div style={{fontSize: 25, fontWeight: 600, color: '#e2e8f0', marginTop: 6}}>{item.note}</div>}
							</div>
						);
					})}
				</div>
			</GlassCard>
			<StampBadge text={scene.visualData?.badge || scene.label || 'DÒNG THỜI GIAN'} color={ACCENT} lf={lf} top={145} />
			<CornerHost scene={scene} talk={talk} mouthState={mouthState} lf={lf} pose="point" size={290} left={20} top={865} />
		</>
	);
};
