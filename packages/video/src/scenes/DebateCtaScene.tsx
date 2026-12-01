import React from 'react';
import {easeAt} from '../motion/presets';
import {HumanCharacter} from '../rig';
import {ACCENT, CYAN, FONT, StampBadge, type SceneComponentProps} from './shared';

export const DebateCtaScene: React.FC<SceneComponentProps> = ({scene, talk, mouthState, lf}) => {
	const cardIn = easeAt(lf, 1, 10, 'elasticPop');
	const bounce = Math.sin(lf * 0.22) * 12;
	const question = scene.visualData?.ctaQuestion || scene.words.map((w) => w.text).join(' ') || 'Bạn nghĩ sao về chuyện này?';

	return (
		<>
			{/* Thẻ câu hỏi kích thích comment */}
			<div
				style={{
					position: 'absolute',
					left: 80,
					top: 265,
					width: 920,
					padding: '38px 42px',
					borderRadius: 34,
					background: 'rgba(15, 23, 42, 0.9)',
					border: `4px solid ${ACCENT}`,
					fontFamily: FONT,
					textAlign: 'center',
					boxShadow: '0 24px 60px rgba(0,0,0,0.55)',
					transform: `scale(${0.8 + 0.2 * cardIn})`,
					opacity: cardIn,
				}}
			>
				<div style={{fontSize: 28, fontWeight: 800, color: CYAN, letterSpacing: '0.06em', marginBottom: 14}}>
					BÌNH LUẬN Ý KIẾN CỦA BẠN
				</div>
				<div style={{fontSize: 48, fontWeight: 800, color: '#ffffff', lineHeight: 1.25}}>{question}</div>
			</div>

			{/* Nhân vật chỉ tay + mũi tên trỏ xuống phần comment */}
			<div style={{position: 'absolute', left: 260, top: 585}}>
				<HumanCharacter width={460} emotion="vui" pose="point" talk={talk} mouthState={mouthState} lineFrame={lf} lookX={0.25} />
			</div>

			<div
				style={{
					position: 'absolute',
					right: 170,
					top: 760 + bounce,
					fontFamily: FONT,
					fontSize: 96,
					fontWeight: 900,
					color: ACCENT,
					textShadow: '0 8px 24px rgba(0,0,0,0.6)',
				}}
			>
				👇
			</div>
			<StampBadge text={scene.visualData?.badge || 'TRANH LUẬN'} color={ACCENT} lf={lf} top={155} />
		</>
	);
};
