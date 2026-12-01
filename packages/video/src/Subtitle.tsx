import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACCENT, CYAN, displayText} from './scenes/shared';
import type {Word} from './types';

const CHUNK_SIZE = 4;

/**
 * Phụ đề viral TikTok: chia từng cụm 2–4 từ theo mốc thời gian thực, pop mượt khi chuyển cụm,
 * highlight vàng từ đang đọc, đặt gọn trong TikTok Safe Zone (tránh cột nút bên phải & caption đáy).
 */
export const Subtitle: React.FC<{
	words: Word[];
	startFrame: number;
	who?: 'host' | 'guest';
	name?: string;
	story?: boolean;
}> = ({words, startFrame, who = 'host', name, story = false}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;

	// Chia words của beat thành các chunk 3–4 từ để chữ to, dễ đọc nhanh trên TikTok
	const chunks: Word[][] = [];
	for (let i = 0; i < words.length; i += CHUNK_SIZE) {
		chunks.push(words.slice(i, i + CHUNK_SIZE));
	}
	const activeChunkIdx = Math.max(
		0,
		chunks.findIndex((c) => t >= c[0].start && t <= c[c.length - 1].end + 0.18),
	);
	const fallbackIdx = chunks.findLastIndex((c) => t >= c[0].start);
	const idx = activeChunkIdx >= 0 ? activeChunkIdx : Math.max(0, fallbackIdx);
	const visible = chunks[idx] ?? words;
	const chunkStartFrame = visible[0] ? Math.round(visible[0].start * fps) : startFrame;

	const pop = spring({frame: Math.max(0, frame - chunkStartFrame), fps, config: {damping: 16, stiffness: 220}});
	const speakerColor = who === 'guest' ? CYAN : ACCENT;

	return (
		<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			{story && name && who === 'guest' && (
				<div
					style={{
						...displayText,
						fontSize: 34,
						fontWeight: 800,
						textTransform: 'uppercase',
						letterSpacing: '0.07em',
						color: speakerColor,
						marginBottom: 8,
						background: 'rgba(15,23,42,0.78)',
						padding: '4px 16px',
						borderRadius: 999,
					}}
				>
					{name}
				</div>
			)}
			<div
				style={{
					...displayText,
					background: 'rgba(7, 10, 20, 0.72)',
					border: '2px solid rgba(255,255,255,0.12)',
					borderLeft: story ? `8px solid ${speakerColor}` : '2px solid rgba(255,255,255,0.12)',
					borderRadius: 22,
					padding: '14px 24px 18px',
					fontSize: 64,
					fontWeight: 800,
					lineHeight: 1.25,
					transform: `translateY(${(1 - pop) * 14}px) scale(${0.94 + 0.06 * pop})`,
					opacity: Math.min(1, pop * 1.6),
					boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
					display: 'flex',
					flexWrap: 'wrap',
					justifyContent: 'center',
					columnGap: 20,
					rowGap: 4,
				}}
			>
				{visible.map((w, i) => {
					const active = t >= w.start && t < w.end + 0.06;
					return (
						<span
							key={`${idx}-${i}`}
							style={{
								display: 'inline-block',
								color: active ? ACCENT : '#ffffff',
								transform: active ? 'scale(1.08)' : 'scale(1)',
								textShadow: active ? `0 0 22px ${ACCENT}88, 0 4px 12px rgba(0,0,0,0.8)` : undefined,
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
