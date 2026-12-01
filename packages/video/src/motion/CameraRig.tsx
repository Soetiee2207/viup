import React from 'react';
import {AbsoluteFill, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Camera} from '../types';
import {easeAt} from './presets';

type CamTransform = {
	x: number;
	y: number;
	scale: number;
	rotateDeg: number;
};

const computeCamera = (camera: Camera, lf: number, len: number, fps: number, frame: number): CamTransform => {
	const t = len > 0 ? Math.min(1, lf / len) : 0;

	switch (camera) {
		case 'pan-left':
			return {x: 22 - 44 * t, y: 0, scale: 1.06 + 0.03 * t, rotateDeg: 0};
		case 'pan-right':
			return {x: -22 + 44 * t, y: 0, scale: 1.06 + 0.03 * t, rotateDeg: 0};
		case 'closeup': {
			const p = easeAt(lf, 0, Math.min(24, len), 'smoothOut');
			return {x: 0, y: -12 * p, scale: 1.08 + 0.07 * p, rotateDeg: 0};
		}
		case 'zoom-punch': {
			const s = spring({frame: lf, fps, config: {damping: 15, stiffness: 190}});
			return {x: 0, y: 0, scale: 1.02 + (1 - s) * 0.1 + 0.02 * t, rotateDeg: 0};
		}
		case 'shake': {
			const amp = lf < 14 ? 11 * (1 - lf / 14) : 0;
			const dx = (random(`shx${frame}`) - 0.5) * 2 * amp;
			const dy = (random(`shy${frame}`) - 0.5) * 2 * amp;
			return {x: dx, y: dy, scale: 1.05 + 0.03 * t, rotateDeg: (random(`shr${frame}`) - 0.5) * 0.8 * (amp / 11)};
		}
		case 'dolly-in': {
			const p = easeAt(lf, 0, len, 'smoothOut');
			return {x: 0, y: -10 * p, scale: 1.0 + 0.11 * p, rotateDeg: 0};
		}
		case 'dolly-out': {
			const p = easeAt(lf, 0, len, 'smoothOut');
			return {x: 0, y: 8 * (1 - p), scale: 1.12 - 0.09 * p, rotateDeg: 0};
		}
		case 'dutch-tilt': {
			const p = easeAt(lf, 0, len, 'snap');
			return {x: -10 + 20 * p, y: 0, scale: 1.07, rotateDeg: -2.8 + 4.4 * p};
		}
		case 'whip-push': {
			const p = easeAt(lf, 0, Math.min(12, len), 'elasticPop');
			return {x: (1 - p) * -28, y: 0, scale: 1.01 + 0.09 * p + 0.02 * t, rotateDeg: (1 - p) * -1.8};
		}
		case 'handheld-breath': {
			const bx = Math.sin(lf * 0.09) * 6 + Math.cos(lf * 0.17) * 3;
			const by = Math.cos(lf * 0.11) * 5 + Math.sin(lf * 0.05) * 3;
			const br = Math.sin(lf * 0.07) * 0.45;
			return {x: bx, y: by, scale: 1.045 + 0.015 * Math.sin(lf * 0.08), rotateDeg: br};
		}
		case 'wide':
		default:
			return {x: 0, y: 0, scale: 1.02 + 0.03 * t, rotateDeg: 0};
	}
};

const layerStyle = (cam: CamTransform, depth: number): React.CSSProperties => {
	const s = 1 + (cam.scale - 1) * depth;
	const x = cam.x * depth;
	const y = cam.y * depth;
	const r = cam.rotateDeg * Math.min(1, depth);
	return {
		transform: `perspective(1200px) translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`,
		transformOrigin: '50% 45%',
	};
};

/**
 * CameraRig 2.5D 3 lớp parallax (bg 0.35x, mid 1.0x, fg 1.28x), thuần CSS transform deterministic.
 */
export const CameraRig: React.FC<{
	camera: Camera;
	lf: number;
	len: number;
	bgLayer: React.ReactNode;
	midLayer: React.ReactNode;
	fgLayer?: React.ReactNode;
}> = ({camera, lf, len, bgLayer, midLayer, fgLayer}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const cam = computeCamera(camera, lf, len, fps, frame);

	return (
		<AbsoluteFill style={{overflow: 'hidden'}}>
			<AbsoluteFill style={layerStyle(cam, 0.35)}>{bgLayer}</AbsoluteFill>
			<AbsoluteFill style={layerStyle(cam, 1.0)}>{midLayer}</AbsoluteFill>
			{fgLayer && <AbsoluteFill style={{...layerStyle(cam, 1.28), pointerEvents: 'none'}}>{fgLayer}</AbsoluteFill>}
		</AbsoluteFill>
	);
};
