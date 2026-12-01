import React from 'react';
import {easeAt, staggerAt} from '../motion/presets';
import {GlassCard, RedThreadPath} from '../primitives';
import {ACCENT, CornerHost, CYAN, EMERALD, FONT, IconBadge, StampBadge, type SceneComponentProps} from './shared';

export const FlowDiagramScene: React.FC<SceneComponentProps> = ({scene, talk, mouthState, lf}) => {
	const steps = scene.visualData?.flowSteps?.length
		? scene.visualData.flowSteps.slice(0, 4)
		: [
				{title: 'Kích thích', note: 'Tín hiệu đầu vào bất ngờ', icon: 'high-voltage'},
				{title: 'Xử lý não bộ', note: 'Phản ứng tức thì', icon: 'brain'},
				{title: 'Kết quả', note: 'Hành vi thay đổi rõ rệt', icon: 'light-bulb'},
			];

	const count = steps.length;
	const boxHeight = count <= 3 ? 156 : 126;
	const gap = count <= 3 ? 44 : 30;
	const padY = 30;
	const cardHeight = padY * 2 + count * boxHeight + (count - 1) * gap;
	const cueFrames = scene.cueFrames;

	return (
		<>
			<GlassCard
				mood={scene.mood}
				accentColor={CYAN}
				style={{
					position: 'absolute',
					left: 70,
					top: 235,
					width: 940,
					height: cardHeight,
					padding: `${padY}px 44px`,
					overflow: 'hidden',
				}}
			>
				{/* Mũi tên vector tự vẽ nối chính xác giữa các node */}
				<svg width={852} height={cardHeight} style={{position: 'absolute', left: 44, top: 0, pointerEvents: 'none'}}>
					{steps.slice(0, -1).map((_, i) => {
						const startF = cueFrames?.[i + 1] !== undefined ? Math.max(0, cueFrames[i + 1] - 8) : 5 + i * 7;
						const y1 = padY + i * (boxHeight + gap) + boxHeight + 4;
						const y2 = padY + (i + 1) * (boxHeight + gap) - 6;
						return (
							<RedThreadPath
								key={i}
								x1={426}
								y1={y1}
								x2={426}
								y2={y2}
								lf={lf}
								startFrame={startF}
								durationFrames={10}
								color={i === steps.length - 2 ? ACCENT : CYAN}
								strokeWidth={5}
								arrow
							/>
						);
					})}
				</svg>

				<div style={{position: 'relative', display: 'flex', flexDirection: 'column', gap}}>
					{steps.map((step, i) => {
						const startF = cueFrames?.[i];
						const p = startF !== undefined ? easeAt(lf, startF, 9, 'elasticPop') : staggerAt(lf, i, 1, 7, 9, 'elasticPop');
						const isLast = i === steps.length - 1;
						const nodeColor = isLast ? ACCENT : i === 0 ? CYAN : EMERALD;
						return (
							<div
								key={i}
								style={{
									height: boxHeight,
									borderRadius: 24,
									background: isLast ? 'rgba(245, 184, 65, 0.14)' : 'rgba(30, 41, 59, 0.88)',
									border: `2.5px solid ${nodeColor}${isLast ? 'cc' : '77'}`,
									padding: '16px 26px',
									display: 'flex',
									alignItems: 'center',
									gap: 22,
									opacity: p,
									transform: `translateY(${(1 - p) * 26}px) scale(${0.92 + 0.08 * p})`,
									boxShadow: '0 12px 28px rgba(0,0,0,0.35)',
								}}
							>
								<div
									style={{
										width: 56,
										height: 56,
										borderRadius: 16,
										background: nodeColor,
										color: '#0f172a',
										fontFamily: FONT,
										fontSize: 28,
										fontWeight: 900,
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										flexShrink: 0,
									}}
								>
									{i + 1}
								</div>
								{step.icon && <IconBadge icon={step.icon} size={70} />}
								<div style={{flex: 1, minWidth: 0}}>
									<div style={{fontSize: count <= 3 ? 33 : 29, fontWeight: 800, color: '#ffffff', lineHeight: 1.2}}>
										{step.title}
									</div>
									{step.note && (
										<div style={{fontSize: count <= 3 ? 24 : 21, fontWeight: 600, color: '#cbd5e1', marginTop: 6, lineHeight: 1.25}}>
											{step.note}
										</div>
									)}
								</div>
							</div>
						);
					})}
				</div>
			</GlassCard>
			<StampBadge text={scene.visualData?.badge || scene.label || 'SƠ ĐỒ CƠ CHẾ'} color={CYAN} lf={lf} top={145} />
			<CornerHost scene={scene} talk={talk} mouthState={mouthState} lf={lf} pose="point" size={290} left={24} top={875} />
		</>
	);
};
