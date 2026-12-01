import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACCENT, CORAL, CYAN, displayText, EMERALD} from './scenes/shared';
import type {CaptionPreset, Mood, Word} from './types';

const CHUNK_SIZE = 4;

const DEFAULT_PRESET_BY_MOOD: Record<Mood, CaptionPreset> = {
	mystery: 'mystery-glow',
	eerie: 'mystery-glow',
	curious: 'box-highlight',
	funny: 'comic-slam',
	mindblown: 'neon-pop',
};

const isKeyToken = (text: string) => {
	const clean = text.replace(/[.,!?:;…"'()]/g, '');
	return /\d|%/.test(clean) || (clean.length >= 2 && clean === clean.toUpperCase() && /\p{L}/u.test(clean));
};

/**
 * Phụ đề viral TikTok với 4 Caption Presets theo mood/stylePack + nhấn mạnh số liệu/từ khóa,
 * luôn nằm gọn trong TikTok Safe Zone (top 1210, chừa 135px phải & 420px đáy).
 */
export const Subtitle: React.FC<{
	words: Word[];
	startFrame: number;
	who?: 'host' | 'guest';
	name?: string;
	story?: boolean;
	preset?: CaptionPreset | null;
	mood?: Mood;
}> = ({words, startFrame, who = 'host', name, story = false, preset, mood = 'mystery'}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	const activePreset: CaptionPreset = preset ?? DEFAULT_PRESET_BY_MOOD[mood] ?? 'neon-pop';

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

	const boxStyleByPreset: Record<CaptionPreset, React.CSSProperties> = {
		'neon-pop': {
			background: 'rgba(7, 10, 20, 0.74)',
			border: `2px solid ${CYAN}44`,
			boxShadow: `0 14px 36px rgba(0,0,0,0.5), 0 0 24px ${CYAN}22`,
		},
		'box-highlight': {
			background: 'rgba(15, 23, 42, 0.86)',
			border: '2px solid rgba(255,255,255,0.16)',
			boxShadow: '0 14px 36px rgba(0,0,0,0.48)',
		},
		'mystery-glow': {
			background: 'rgba(6, 9, 19, 0.82)',
			border: '1.5px solid rgba(148,163,184,0.28)',
			boxShadow: '0 16px 42px rgba(0,0,0,0.65)',
		},
		'comic-slam': {
			background: '#0f172a',
			border: `4px solid ${ACCENT}`,
			boxShadow: `6px 8px 0px ${CORAL}`,
		},
	};

	const activeTokenColor =
		activePreset === 'neon-pop'
			? CYAN
			: activePreset === 'mystery-glow'
				? EMERALD
				: ACCENT;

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
					...boxStyleByPreset[activePreset],
					borderLeft: story ? `8px solid ${speakerColor}` : boxStyleByPreset[activePreset].border,
					borderRadius: activePreset === 'comic-slam' ? 18 : 22,
					padding: '14px 24px 18px',
					fontSize: 62,
					fontWeight: 800,
					lineHeight: 1.25,
					transform: `translateY(${(1 - pop) * 14}px) scale(${0.94 + 0.06 * pop})`,
					opacity: Math.min(1, pop * 1.6),
					display: 'flex',
					flexWrap: 'wrap',
					justifyContent: 'center',
					columnGap: 18,
					rowGap: 6,
				}}
			>
				{visible.map((w, i) => {
					const active = t >= w.start && t < w.end + 0.06;
					const keyWord = isKeyToken(w.text);
					const isBoxed = activePreset === 'box-highlight' && active;
					return (
						<span
							key={`${idx}-${i}`}
							style={{
								display: 'inline-block',
								padding: isBoxed ? '0 12px' : '0 2px',
								borderRadius: isBoxed ? 12 : 0,
								background: isBoxed ? ACCENT : 'transparent',
								color: isBoxed ? '#0f172a' : active ? activeTokenColor : keyWord ? ACCENT : '#ffffff',
								transform: active ? 'scale(1.12)' : keyWord ? 'scale(1.06)' : 'scale(1)',
								textShadow:
									!isBoxed && active
										? `0 0 22px ${activeTokenColor}88, 0 4px 12px rgba(0,0,0,0.8)`
										: activePreset === 'comic-slam'
											? '3px 3px 0 #000000'
											: undefined,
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
