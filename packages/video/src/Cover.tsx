import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Background} from './Background';
import {HumanCharacter, SideCharacter} from './rig';
import {ACCENT, CORAL, displayText} from './scenes/shared';
import type {Guest, Mood} from './types';

export const coverText = (title: string) =>
	title
		.replace(/#\S+/g, '')
		.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '')
		.replace(/\s+/g, ' ')
		.trim();

// Ảnh bìa TikTok (khung 0–1): chữ ở y≈270 và nhân vật ở giữa dưới để không bị crop trong lưới 3:4 của TikTok Profile.
export const Cover: React.FC<{title: string; mood?: Mood; guest?: Guest | null}> = ({
	title,
	mood = 'mystery',
	guest,
}) => {
	const text = coverText(title);
	const fontSize = text.length > 50 ? 86 : text.length > 36 ? 98 : text.length > 24 ? 112 : 128;

	return (
		<AbsoluteFill>
			<Background kind="spotlight" mood={mood} emotion="ngacnhien" seed={7} />
			<div
				style={{
					...displayText,
					position: 'absolute',
					top: 265,
					left: 64,
					right: 64,
					fontSize,
					textTransform: 'uppercase',
				}}
			>
				{text}
				<div style={{margin: '24px auto 0', height: 12, width: 220, borderRadius: 6, background: ACCENT}} />
			</div>
			<div
				style={{
					position: 'absolute',
					left: '50%',
					top: 1050,
					width: 680,
					height: 680,
					borderRadius: '50%',
					background: `radial-gradient(circle, ${CORAL}38 0%, transparent 68%)`,
					transform: 'translate(-50%, -50%)',
				}}
			/>
			{guest ? (
				<>
					<div style={{position: 'absolute', left: 35, top: 820}}>
						<HumanCharacter width={560} emotion="ngacnhien" pose="shock" talk={0} lineFrame={20} lookX={0.5} />
					</div>
					<div style={{position: 'absolute', right: 35, top: 820}}>
						<SideCharacter guest={guest} width={520} emotion="vui" pose="idle" talk={0} lineFrame={20} active />
					</div>
				</>
			) : (
				<div style={{position: 'absolute', left: 220, top: 760}}>
					<HumanCharacter width={640} emotion="ngacnhien" pose="shock" talk={0} lineFrame={20} />
				</div>
			)}
		</AbsoluteFill>
	);
};
