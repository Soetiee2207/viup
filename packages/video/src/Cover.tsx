import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Background} from './Background';
import {Character} from './Character';
import {TalkingProp} from './Prop';
import {ACCENT, displayText, type CrabConfig} from './Scene';
import {hasOwnFace} from './timeline';
import type {Guest} from './types';

// Bỏ emoji/hashtag khỏi tiêu đề để chữ trên ảnh bìa sạch
export const coverText = (title: string) =>
	title
		.replace(/#\S+/g, '')
		.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '')
		.replace(/\s+/g, ' ')
		.trim();

// Ảnh bìa: câu hỏi to ở trên, cua lớn ở dưới (+ nhân vật khách nếu có).
// Lưới hồ sơ TikTok cắt ảnh còn ~3:4 ở giữa (bỏ ~240px trên/dưới) -> chữ và mặt cua nằm trong y≈260–1680.
export const Cover: React.FC<{title: string; crab: CrabConfig; guest?: Guest | null}> = ({title, crab, guest}) => {
	const text = coverText(title);
	const fontSize = text.length > 50 ? 92 : text.length > 36 ? 104 : text.length > 24 ? 120 : 140;
	return (
		<AbsoluteFill>
			<Background kind="burst" emotion="binhthuong" seed={7} />
			<div
				style={{
					...displayText,
					position: 'absolute',
					top: 270,
					left: 60,
					right: 60,
					fontSize,
					textTransform: 'uppercase',
				}}
			>
				{text}
				<div style={{margin: '24px auto 0', height: 12, width: 220, borderRadius: 6, background: ACCENT}} />
			</div>
			{guest && (
				<TalkingProp
					icon={guest.icon}
					size={500}
					face={!hasOwnFace(guest.icon)}
					emotion="vui"
					talk={0}
					enter={30}
					seed="guest"
					style={{position: 'absolute', left: 560, top: 940}}
				/>
			)}
			<div style={{position: 'absolute', left: guest ? -20 : 90, top: 960}}>
				<Character image={crab.image} width={900} face={crab.face} emotion="ngacnhien" talk={0} lineFrame={30} />
			</div>
		</AbsoluteFill>
	);
};
