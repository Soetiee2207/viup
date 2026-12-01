import {useEffect, useLayoutEffect, useRef, type DependencyList, type RefObject} from 'react';
import gsap from 'gsap';
import {clamp01} from './presets';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Đồng bộ GSAP Timeline bị pause với frame hiện tại của Remotion (100% deterministic, không chạy requestAnimationFrame).
 */
export const useGsapTimeline = (
	scopeRef: RefObject<HTMLElement | SVGSVGElement | null>,
	build: (tl: gsap.core.Timeline) => void,
	frame: number,
	durationInFrames: number,
	deps: DependencyList = [],
) => {
	const tlRef = useRef<gsap.core.Timeline | null>(null);

	useIsomorphicLayoutEffect(() => {
		const el = scopeRef.current;
		if (!el) return;
		const ctx = gsap.context(() => {
			const tl = gsap.timeline({paused: true});
			build(tl);
			tl.progress(clamp01(frame / Math.max(1, durationInFrames)));
			tlRef.current = tl;
		}, el);
		return () => {
			tlRef.current = null;
			ctx.revert();
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, deps);

	useIsomorphicLayoutEffect(() => {
		if (!tlRef.current) return;
		tlRef.current.progress(clamp01(frame / Math.max(1, durationInFrames)));
	}, [frame, durationInFrames]);
};
