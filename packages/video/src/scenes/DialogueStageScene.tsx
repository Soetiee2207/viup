import React from 'react';
import {easeAt} from '../motion/presets';
import {HumanCharacter, SideCharacter} from '../rig';
import {ACCENT, CYAN, FONT, type SceneComponentProps} from './shared';

export const DialogueStageScene: React.FC<SceneComponentProps> = ({scene, talk, mouthState, lf}) => {
	const enter = easeAt(lf, 0, 10, 'smoothOut');
	const guest = scene.guest ?? {name: 'Nhân Chứng', voice: 'nu' as const};
	const hostTurn = scene.who === 'host';
	const guestTurn = scene.who === 'guest';

	return (
		<>
			{/* Bảng tên nhân vật phụ */}
			<div
				style={{
					position: 'absolute',
					right: 70,
					top: 335,
					padding: '10px 22px',
					borderRadius: 999,
					background: guestTurn ? CYAN : 'rgba(15, 23, 42, 0.72)',
					color: guestTurn ? '#0f172a' : '#cbd5e1',
					fontFamily: FONT,
					fontSize: 28,
					fontWeight: 800,
					border: `2px solid ${CYAN}`,
				}}
			>
				{guest.name}
			</div>

			{/* Host bên trái */}
			<div
				style={{
					position: 'absolute',
					left: 30,
					top: 500,
					transform: `translateX(${(1 - enter) * -90}px) scale(${hostTurn ? 1.04 : 0.94})`,
					opacity: hostTurn ? 1 : 0.78,
				}}
			>
				<HumanCharacter
					width={460}
					emotion={hostTurn ? scene.emotion : 'binhthuong'}
					pose={hostTurn ? scene.pose : 'idle'}
					talk={hostTurn ? talk : 0}
					mouthState={hostTurn ? mouthState : 'closed'}
					lineFrame={lf}
					lookX={0.65}
				/>
			</div>

			{/* Side Character bên phải */}
			<div
				style={{
					position: 'absolute',
					right: 30,
					top: 470,
					transform: `translateX(${(1 - enter) * 90}px)`,
				}}
			>
				<SideCharacter
					guest={guest}
					width={460}
					emotion={guestTurn ? scene.emotion : 'binhthuong'}
					pose={guestTurn ? scene.pose : 'idle'}
					talk={guestTurn ? talk : 0}
					mouthState={guestTurn ? mouthState : 'closed'}
					lineFrame={lf}
					active={guestTurn}
				/>
			</div>

			{/* Nhãn người nói nhỏ phía trên Host */}
			<div
				style={{
					position: 'absolute',
					left: 70,
					top: 335,
					padding: '10px 22px',
					borderRadius: 999,
					background: hostTurn ? ACCENT : 'rgba(15, 23, 42, 0.72)',
					color: hostTurn ? '#0f172a' : '#cbd5e1',
					fontFamily: FONT,
					fontSize: 28,
					fontWeight: 800,
					border: `2px solid ${ACCENT}`,
				}}
			>
				HOST
			</div>
		</>
	);
};
