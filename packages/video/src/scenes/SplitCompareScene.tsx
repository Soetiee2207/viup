import React from 'react';
import {easeAt} from '../motion/presets';
import {ACCENT, CORAL, CornerHost, CYAN, FONT, IconBadge, StampBadge, type SceneComponentProps} from './shared';

export const SplitCompareScene: React.FC<SceneComponentProps> = ({scene, talk, mouthState, lf}) => {
	const leftIn = easeAt(lf, 0, 10, 'whip');
	const rightIn = easeAt(lf, 4, 10, 'whip');
	const vsPop = easeAt(lf, 7, 9, 'elasticPop');
	const cmp = scene.visualData?.compare ?? {
		leftTitle: 'KỲ VỌNG',
		leftText: 'Điều bạn vẫn tin bấy lâu',
		leftIcon: scene.props[0]?.icon,
		rightTitle: 'THỰC TẾ',
		rightText: 'Sự thật gây bất ngờ',
		rightIcon: scene.props[1]?.icon,
	};

	return (
		<>
			{/* Nửa trái */}
			<div
				style={{
					position: 'absolute',
					left: 60,
					top: 260,
					width: 455,
					height: 680,
					borderRadius: 30,
					background: 'rgba(14, 116, 144, 0.38)',
					border: `3px solid ${CYAN}88`,
					padding: '38px 26px',
					fontFamily: FONT,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
					textAlign: 'center',
					transform: `translateX(${(1 - leftIn) * -320}px)`,
					opacity: leftIn,
				}}
			>
				{cmp.leftIcon && <IconBadge icon={cmp.leftIcon} size={180} style={{marginBottom: 24}} />}
				<div style={{fontSize: 42, fontWeight: 800, color: CYAN}}>{cmp.leftTitle}</div>
				{cmp.leftText && <div style={{fontSize: 28, fontWeight: 600, color: '#e2e8f0', marginTop: 14, lineHeight: 1.35}}>{cmp.leftText}</div>}
			</div>

			{/* Nửa phải */}
			<div
				style={{
					position: 'absolute',
					right: 60,
					top: 260,
					width: 455,
					height: 680,
					borderRadius: 30,
					background: 'rgba(190, 18, 60, 0.36)',
					border: `3px solid ${CORAL}88`,
					padding: '38px 26px',
					fontFamily: FONT,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
					textAlign: 'center',
					transform: `translateX(${(1 - rightIn) * 320}px)`,
					opacity: rightIn,
				}}
			>
				{cmp.rightIcon && <IconBadge icon={cmp.rightIcon} size={180} style={{marginBottom: 24}} />}
				<div style={{fontSize: 42, fontWeight: 800, color: CORAL}}>{cmp.rightTitle}</div>
				{cmp.rightText && <div style={{fontSize: 28, fontWeight: 600, color: '#e2e8f0', marginTop: 14, lineHeight: 1.35}}>{cmp.rightText}</div>}
			</div>

			{/* Huy hiệu VS ở giữa */}
			<div
				style={{
					position: 'absolute',
					left: '50%',
					top: 550,
					width: 112,
					height: 112,
					borderRadius: '50%',
					background: ACCENT,
					color: '#0f172a',
					border: '6px solid #0f172a',
					fontFamily: FONT,
					fontSize: 44,
					fontWeight: 900,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					transform: `translate(-50%, -50%) scale(${vsPop})`,
					boxShadow: '0 14px 30px rgba(0,0,0,0.45)',
				}}
			>
				VS
			</div>
			<StampBadge text={scene.visualData?.badge || scene.label || 'SO SÁNH'} color={ACCENT} lf={lf} top={155} />
			<CornerHost scene={scene} talk={talk} mouthState={mouthState} lf={lf} pose="shrug" size={290} left={28} top={860} />
		</>
	);
};
