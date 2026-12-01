import React from 'react';
import {easeAt, staggerAt} from '../motion/presets';
import {GlassCard, RedThreadPath} from '../primitives';
import {CORAL, CornerHost, FONT, IconBadge, StampBadge, type SceneComponentProps} from './shared';

const POSITIONS = [
	{x: 90, y: 290, rot: -3},
	{x: 560, y: 310, rot: 3},
	{x: 130, y: 610, rot: 2},
	{x: 550, y: 630, rot: -2.5},
];

export const EvidenceBoardScene: React.FC<SceneComponentProps> = ({scene, talk, mouthState, lf}) => {
	const cards = scene.visualData?.cards?.length
		? scene.visualData.cards.slice(0, 4)
		: [
				{title: scene.label || 'MANH MỐI #1', note: 'Chi tiết đáng ngờ'},
				{title: 'CHỨNG CỨ #2', note: 'Chưa thể giải thích'},
			];
	const cueFrames = scene.cueFrames;
	const twoCards = cards.length <= 2;
	const cardPositions = twoCards
		? [
				{x: 90, y: 350, rot: -2.5},
				{x: 550, y: 410, rot: 2.5},
			]
		: POSITIONS;

	return (
		<>
			<GlassCard
				mood={scene.mood}
				accentColor={CORAL}
				style={{
					position: 'absolute',
					left: 55,
					top: 235,
					width: 970,
					height: twoCards ? 520 : 740,
				}}
			>
				<div />
			</GlassCard>
			{/* Dây chỉ đỏ nối giữa các thẻ chứng cứ */}
			<svg width={1080} height={1050} style={{position: 'absolute', pointerEvents: 'none'}}>
				{cards.slice(0, -1).map((_, i) => {
					const a = cardPositions[i];
					const b = cardPositions[i + 1];
					const startF = cueFrames?.[i + 1] !== undefined ? Math.max(0, cueFrames[i + 1] - 6) : 5 + i * 4;
					return (
						<RedThreadPath
							key={i}
							x1={a.x + 195}
							y1={a.y + 30}
							x2={b.x + 195}
							y2={b.y + 30}
							lf={lf}
							startFrame={startF}
							durationFrames={12}
							color={CORAL}
							strokeWidth={5}
						/>
					);
				})}
			</svg>
			{/* Các thẻ ghim */}
			{cards.map((c, i) => {
				const pos = cardPositions[i];
				const startF = cueFrames?.[i];
				const p = startF !== undefined ? easeAt(lf, startF, 9, 'elasticPop') : staggerAt(lf, i, 2, 4, 10, 'elasticPop');
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: pos.x,
							top: pos.y,
							width: 390,
							padding: '26px 24px',
							borderRadius: 18,
							background: '#f8fafc',
							color: '#0f172a',
							fontFamily: FONT,
							boxShadow: '0 16px 32px rgba(0,0,0,0.4)',
							transform: `rotate(${pos.rot}deg) scale(${0.7 + 0.3 * p})`,
							opacity: p,
						}}
					>
						<div
							style={{
								position: 'absolute',
								top: -10,
								left: '50%',
								width: 22,
								height: 22,
								borderRadius: '50%',
								background: CORAL,
								border: '3px solid #0f172a',
								transform: 'translateX(-50%)',
							}}
						/>
						<div style={{display: 'flex', alignItems: 'center', gap: 14}}>
							{c.icon && <IconBadge icon={c.icon} size={64} />}
							<div>
								<div style={{fontSize: 30, fontWeight: 800, lineHeight: 1.2}}>{c.title}</div>
								{c.note && <div style={{fontSize: 22, fontWeight: 600, color: '#475569', marginTop: 6}}>{c.note}</div>}
							</div>
						</div>
					</div>
				);
			})}
			<StampBadge text={scene.visualData?.badge || scene.label || 'HỒ SƠ BÍ ẨN'} lf={lf} top={145} />
			<CornerHost scene={scene} talk={talk} mouthState={mouthState} lf={lf} pose="hold-prop" size={300} left={30} top={850} />
		</>
	);
};
