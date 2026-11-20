import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACCENT, displayText, SOFT} from './Scene';
import type {Word} from './types';

// Phụ đề kiểu Shorts: hiện nhóm từ của beat hiện tại, tô màu nhấn đúng từ đang đọc (mốc WordBoundary)
// Video kể chuyện: thêm vạch màu bên trái khung theo người nói (cua: cam, khách: xanh) + tên khách
export const Subtitle: React.FC<{words: Word[]; startFrame: number; who?: 'crab' | 'guest'; name?: string; story?: boolean}> = ({
	words,
	startFrame,
	who = 'crab',
	name,
	story = false,
}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	const pop = spring({frame: frame - startFrame, fps, config: SOFT});
	const color = who === 'guest' ? '#5fb3d9' : '#e8734a';

	// Luôn có nền tối mờ để đọc được cả khi phụ đề nằm trên cua/đồ vật sáng màu
	const box: React.CSSProperties = {
		background: 'rgba(8,10,18,0.6)',
		borderRadius: 18,
		padding: '14px 22px 18px',
		...(story ? {borderLeft: `10px solid ${color}`} : {}),
	};
	return (
		<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			{story && name && who === 'guest' && (
				<div
					style={{
						...displayText,
						fontSize: 40,
						fontWeight: 700,
						textTransform: 'uppercase',
						letterSpacing: '0.06em',
						color,
						marginBottom: 10,
						opacity: pop,
					}}
				>
					{name}
				</div>
			)}
		<div
			style={{
				...displayText,
				...box,
				fontSize: 66,
				fontWeight: 700,
				lineHeight: 1.3,
				transform: `translateY(${(1 - pop) * 16}px)`,
				opacity: pop,
			}}
		>
			{words.map((w, i) => {
				const active = t >= w.start && t < w.end;
				return (
					<span
						key={i}
						style={{
							display: 'inline-block',
							margin: '0 9px',
							color: active ? ACCENT : 'white',
						}}
					>
						{w.text}
					</span>
				);
			})}
		</div>
		</div>
	);
};
