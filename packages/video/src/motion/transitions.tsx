import React from 'react';
import {AbsoluteFill} from 'remotion';
import type {TransitionPresentation, TransitionPresentationComponentProps} from '@remotion/transitions';
import type {Transition} from '../types';

type EmptyProps = Record<string, unknown>;
type WhipProps = {direction: 'left' | 'right'};

const noop = () => {};

const WhipPanComp: React.FC<TransitionPresentationComponentProps<WhipProps>> = ({
	children,
	presentationDirection,
	presentationProgress,
	passedProps,
}) => {
	const dir = passedProps.direction === 'left' ? -1 : 1;
	const p = presentationProgress;
	const tx = presentationDirection === 'entering' ? (1 - p) * -dir * 100 : p * dir * 100;
	const blur = Math.sin(p * Math.PI) * 8;
	const skew = Math.sin(p * Math.PI) * dir * 4;
	return (
		<AbsoluteFill
			style={{
				transform: `translateX(${tx}%) skewX(${skew}deg)`,
				filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined,
			}}
		>
			{children}
		</AbsoluteFill>
	);
};

export const whipPan = (direction: 'left' | 'right'): TransitionPresentation<WhipProps> => ({
	component: WhipPanComp,
	props: {direction},
});

const IrisRevealComp: React.FC<TransitionPresentationComponentProps<EmptyProps>> = ({
	children,
	presentationDirection,
	presentationProgress,
}) => {
	if (presentationDirection === 'exiting') {
		return <AbsoluteFill style={{opacity: 1 - presentationProgress * 0.4}}>{children}</AbsoluteFill>;
	}
	const radius = (presentationProgress * 125).toFixed(1);
	return <AbsoluteFill style={{clipPath: `circle(${radius}% at 50% 48%)`}}>{children}</AbsoluteFill>;
};

export const irisReveal = (): TransitionPresentation<EmptyProps> => ({
	component: IrisRevealComp,
	props: {},
});

const GlitchCutComp: React.FC<TransitionPresentationComponentProps<EmptyProps>> = ({
	children,
	presentationDirection,
	presentationProgress,
}) => {
	if (presentationDirection === 'exiting') {
		return <AbsoluteFill style={{opacity: presentationProgress < 0.35 ? 1 : 0}}>{children}</AbsoluteFill>;
	}
	const burst = Math.max(0, 1 - presentationProgress * 1.4);
	const dx = Math.sin(presentationProgress * 38) * 28 * burst;
	const clipTop = Math.round((presentationProgress * 70) % 40);
	return (
		<AbsoluteFill
			style={{
				transform: `translateX(${dx}px) scale(${1 + 0.04 * burst})`,
				filter: burst > 0.15 ? `hue-rotate(${Math.round(burst * 45)}deg) contrast(1.18)` : undefined,
				clipPath: burst > 0.5 ? `inset(${clipTop}% 0 0 0)` : undefined,
			}}
		>
			{children}
		</AbsoluteFill>
	);
};

export const glitchCut = (): TransitionPresentation<EmptyProps> => ({
	component: GlitchCutComp,
	props: {},
});

const WipeUpComp: React.FC<TransitionPresentationComponentProps<EmptyProps>> = ({
	children,
	presentationDirection,
	presentationProgress,
}) => {
	if (presentationDirection === 'exiting') {
		return (
			<AbsoluteFill
				style={{
					transform: `translateY(${-presentationProgress * 18}%) scale(${1 - presentationProgress * 0.04})`,
					opacity: 1 - presentationProgress * 0.5,
				}}
			>
				{children}
			</AbsoluteFill>
		);
	}
	return (
		<AbsoluteFill
			style={{
				clipPath: `inset(${((1 - presentationProgress) * 100).toFixed(1)}% 0 0 0)`,
				transform: `translateY(${(1 - presentationProgress) * 24}px)`,
			}}
		>
			{children}
		</AbsoluteFill>
	);
};

export const wipeUp = (): TransitionPresentation<EmptyProps> => ({
	component: WipeUpComp,
	props: {},
});

const SlideComp: React.FC<TransitionPresentationComponentProps<EmptyProps>> = ({
	children,
	presentationDirection,
	presentationProgress,
}) => (
	<AbsoluteFill
		style={{
			transform:
				presentationDirection === 'entering'
					? `translateX(${(1 - presentationProgress) * 100}%)`
					: `translateX(${-presentationProgress * 100}%)`,
		}}
	>
		{children}
	</AbsoluteFill>
);

const ZoomComp: React.FC<TransitionPresentationComponentProps<EmptyProps>> = ({
	children,
	presentationDirection,
	presentationProgress,
}) =>
	presentationDirection === 'exiting' ? (
		<AbsoluteFill>{children}</AbsoluteFill>
	) : (
		<AbsoluteFill
			style={{
				transform: `scale(${1 + (1 - presentationProgress) * 0.42})`,
				opacity: Math.min(1, presentationProgress * 1.6),
			}}
		>
			{children}
		</AbsoluteFill>
	);

const SpinComp: React.FC<TransitionPresentationComponentProps<EmptyProps>> = ({
	children,
	presentationDirection,
	presentationProgress,
}) =>
	presentationDirection === 'exiting' ? (
		<AbsoluteFill style={{opacity: 1 - presentationProgress * 0.5}}>{children}</AbsoluteFill>
	) : (
		<AbsoluteFill
			style={{
				transform: `rotate(${(1 - presentationProgress) * -12}deg) scale(${0.65 + 0.35 * presentationProgress})`,
				opacity: Math.min(1, presentationProgress * 2),
			}}
		>
			{children}
		</AbsoluteFill>
	);

export const getPresentationFor = (kind: Transition): TransitionPresentation<Record<string, unknown>> | null => {
	switch (kind) {
		case 'whip-left':
			return whipPan('left') as unknown as TransitionPresentation<Record<string, unknown>>;
		case 'whip-right':
			return whipPan('right') as unknown as TransitionPresentation<Record<string, unknown>>;
		case 'iris':
			return irisReveal();
		case 'glitch-cut':
			return glitchCut();
		case 'wipe-up':
			return wipeUp();
		case 'slide':
			return {component: SlideComp, props: {}};
		case 'zoom':
			return {component: ZoomComp, props: {}};
		case 'spin':
			return {component: SpinComp, props: {}};
		default:
			return null;
	}
};

export const TransitionPair: React.FC<{
	kind: Transition;
	progress: number;
	durationInFrames: number;
	prev: React.ReactNode;
	next: React.ReactNode;
}> = ({kind, progress, durationInFrames, prev, next}) => {
	const pres = getPresentationFor(kind);
	if (!pres) return <AbsoluteFill>{next}</AbsoluteFill>;
	const Comp = pres.component;
	const baseProps = {
		presentationProgress: progress,
		passedProps: pres.props,
		presentationDurationInFrames: durationInFrames,
		onElementImage: noop,
		onUnmount: noop,
		bothEnteringAndExiting: true,
	};
	return (
		<>
			<Comp {...baseProps} presentationDirection="exiting">
				{prev}
			</Comp>
			<Comp {...baseProps} presentationDirection="entering">
				{next}
			</Comp>
		</>
	);
};
