import React from 'react';
import {easeAt, staggerAt} from '../motion/presets';
import {GlassCard} from '../primitives';
import {ACCENT, CornerHost, CYAN, StampBadge, type SceneComponentProps} from './shared';

export const ChatBubbleScene: React.FC<SceneComponentProps> = ({scene, talk, mouthState, lf}) => {
	const messages = scene.visualData?.messages?.length
		? scene.visualData.messages.slice(0, 3)
		: [
				{sender: 'Người dùng mạng', text: 'Ủa chuyện này có thật luôn hả mọi người?!', isSelf: false},
				{sender: 'Nhân chứng', text: 'Thật 100%, tôi chứng kiến tận mắt luôn.', isSelf: true},
			];
	const cueFrames = scene.cueFrames;

	return (
		<>
			<GlassCard
				mood={scene.mood}
				accentColor={CYAN}
				style={{
					position: 'absolute',
					left: 80,
					top: 260,
					width: 920,
					padding: '38px 34px',
					display: 'flex',
					flexDirection: 'column',
					gap: 24,
				}}
			>
				{messages.map((m, i) => {
					const startF = cueFrames?.[i];
					const p = startF !== undefined ? easeAt(lf, startF, 9, 'elasticPop') : staggerAt(lf, i, 2, 7, 10, 'elasticPop');
					return (
						<div
							key={i}
							style={{
								alignSelf: m.isSelf ? 'flex-end' : 'flex-start',
								maxWidth: '84%',
								opacity: p,
								transform: `translateY(${(1 - p) * 28}px) scale(${0.92 + 0.08 * p})`,
							}}
						>
							<div
								style={{
									fontSize: 22,
									fontWeight: 700,
									color: m.isSelf ? ACCENT : CYAN,
									marginBottom: 6,
									textAlign: m.isSelf ? 'right' : 'left',
								}}
							>
								{m.sender}
							</div>
							<div
								style={{
									background: m.isSelf ? '#2563eb' : '#1e293b',
									color: '#ffffff',
									padding: '20px 26px',
									borderRadius: m.isSelf ? '24px 24px 6px 24px' : '24px 24px 24px 6px',
									fontSize: 32,
									fontWeight: 600,
									lineHeight: 1.35,
									border: '2px solid rgba(255,255,255,0.1)',
								}}
							>
								{m.text}
							</div>
						</div>
					);
				})}
			</GlassCard>
			<StampBadge text={scene.visualData?.badge || scene.label || 'TIN NHẮN / CỘNG ĐỒNG'} color={CYAN} lf={lf} top={155} />
			<CornerHost scene={scene} talk={talk} mouthState={mouthState} lf={lf} pose="think" size={290} left={28} top={860} />
		</>
	);
};
