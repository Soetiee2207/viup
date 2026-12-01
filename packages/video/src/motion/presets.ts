import gsap from 'gsap';

// Tắt lagSmoothing để timeline luôn bám sát frame deterministic của Remotion
gsap.ticker.lagSmoothing(0);

export type EaseName = 'elasticPop' | 'whip' | 'smoothOut' | 'snap' | 'linear';

const EASE_DEFS: Record<EaseName, string> = {
	elasticPop: 'back.out(1.7)',
	whip: 'power4.out',
	smoothOut: 'power3.out',
	snap: 'power2.inOut',
	linear: 'none',
};

const parsedCache = new Map<EaseName, (t: number) => number>();

export const getEase = (name: EaseName): ((t: number) => number) => {
	let fn = parsedCache.get(name);
	if (!fn) {
		fn = gsap.parseEase(EASE_DEFS[name]) ?? ((t: number) => t);
		parsedCache.set(name, fn);
	}
	return fn;
};

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export const easeAt = (frame: number, startFrame: number, durationFrames: number, ease: EaseName = 'smoothOut'): number => {
	if (durationFrames <= 0) return frame >= startFrame ? 1 : 0;
	const raw = clamp01((frame - startFrame) / durationFrames);
	return getEase(ease)(raw);
};

export const staggerAt = (
	frame: number,
	index: number,
	baseStart: number,
	staggerFrames: number,
	durationFrames: number,
	ease: EaseName = 'elasticPop',
): number => easeAt(frame, baseStart + index * staggerFrames, durationFrames, ease);

export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
