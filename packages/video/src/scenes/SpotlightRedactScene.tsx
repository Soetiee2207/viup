import React from 'react';
import {easeAt, staggerAt} from '../motion/presets';
import {GlassCard} from '../primitives';
import {ACCENT, CORAL, CornerHost, CYAN, FONT, StampBadge, type SceneComponentProps} from './shared';

export const SpotlightRedactScene: React.FC<SceneComponentProps> = ({scene, talk, mouthState, lf}) => {
	const dossier = scene.visualData?.dossier ?? {
		header: 'HỒ SƠ MẬT · ĐÃ GIẢI MÃ',
		lines: [
			{text: 'Dữ liệu gốc đã bị xóa khỏi hệ thống', redacted: false},
			{text: 'Bản sao cuối cùng được ghi lúc 03:17', redacted: true},
			{text: 'Không ai giải thích được nguồn gốc', redacted: true},
		],
	};
	const lines = dossier.lines.slice(0, 4);
	const cueFrames = scene.cueFrames;
	const scanY = easeAt(lf, 3, 22, 'smoothOut');

	return (
		<>
			<GlassCard
				mood={scene.mood}
				accentColor={CORAL}
				style={{
					position: 'absolute',
					left: 70,
					top: 235,
					width: 940,
					minHeight: 540,
					padding: '34px 44px',
					overflow: 'hidden',
					background: 'linear-gradient(180deg, rgba(17, 24, 39, 0.95) 0%, rgba(9, 13, 24, 0.96) 100%)',
				}}
			>
				{/* Thanh đèn laser quét qua hồ sơ */}
				<div
					style={{
						position: 'absolute',
						left: 0,
						right: 0,
						top: `${14 + scanY * 72}%`,
						height: 6,
						background: `linear-gradient(90deg, transparent, ${CYAN}, ${ACCENT}, transparent)`,
						boxShadow: `0 0 28px ${CYAN}`,
						opacity: scanY > 0.02 && scanY < 0.98 ? 0.9 : 0,
						pointerEvents: 'none',
					}}
				/>

				<div
					style={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						borderBottom: '2px solid rgba(148,163,184,0.22)',
						paddingBottom: 18,
						marginBottom: 28,
					}}
				>
					<span style={{fontFamily: FONT, fontSize: 25, fontWeight: 800, letterSpacing: '0.08em', color: CORAL}}>
						{dossier.header || 'TÀI LIỆU MẬT'}
					</span>
					<span
						style={{
							padding: '4px 14px',
							borderRadius: 8,
							border: `2px solid ${CORAL}`,
							color: CORAL,
							fontSize: 20,
							fontWeight: 800,
						}}
					>
						TOP SECRET
					</span>
				</div>

				<div style={{display: 'flex', flexDirection: 'column', gap: 24}}>
					{lines.map((line, i) => {
						const startF = cueFrames?.[i];
						const appear = staggerAt(lf, i, 1, 4, 8, 'smoothOut');
						const revealStart = startF ?? 8 + i * 7;
						const unredact = line.redacted ? easeAt(lf, revealStart, 10, 'whip') : 1;
						return (
							<div
								key={i}
								style={{
									position: 'relative',
									borderRadius: 18,
									padding: '22px 26px',
									background: 'rgba(30, 41, 59, 0.72)',
									border: `2px solid ${line.redacted && unredact > 0.5 ? ACCENT : 'rgba(148,163,184,0.22)'}`,
									opacity: appear,
									transform: `translateX(${(1 - appear) * 28}px)`,
								}}
							>
								<div
									style={{
										fontSize: 32,
										fontWeight: 700,
										color: line.redacted && unredact > 0.5 ? ACCENT : '#f8fafc',
										lineHeight: 1.32,
									}}
								>
									{line.text}
								</div>
								{line.redacted && unredact < 0.98 && (
									<div
										style={{
											position: 'absolute',
											inset: '14px 18px',
											borderRadius: 10,
											background: '#020617',
											border: '2px solid rgba(251,113,133,0.45)',
											transformOrigin: 'right center',
											transform: `scaleX(${1 - unredact})`,
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'center',
											color: CORAL,
											fontSize: 20,
											fontWeight: 800,
											letterSpacing: '0.16em',
											overflow: 'hidden',
										}}
									>
										[ĐÃ CHE]
									</div>
								)}
							</div>
						);
					})}
				</div>
			</GlassCard>
			<StampBadge text={scene.visualData?.badge || scene.label || 'GIẢI MÃ HỒ SƠ'} color={CORAL} lf={lf} top={145} />
			<CornerHost scene={scene} talk={talk} mouthState={mouthState} lf={lf} pose="hold-prop" size={290} left={24} top={875} />
		</>
	);
};
