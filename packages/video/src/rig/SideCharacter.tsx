import React from 'react';
import type {Emotion, Guest, MouthState, Pose} from '../types';
import {HumanCharacter} from './HumanCharacter';

type Props = {
	guest: Guest;
	width: number;
	emotion: Emotion;
	pose?: Pose;
	talk: number;
	mouthState?: MouthState;
	lineFrame: number;
	active: boolean;
};

/**
 * Nhân vật phụ 2D cách điệu dùng chung hệ rig với màu tóc/áo riêng và lật hướng đối thoại.
 */
export const SideCharacter: React.FC<Props> = ({guest, width, emotion, pose = 'idle', talk, mouthState, lineFrame, active}) => (
	<div
		style={{
			transform: `scale(${active ? 1.04 : 0.94})`,
			opacity: active ? 1 : 0.8,
			transition: 'opacity 150ms ease',
		}}
	>
		<HumanCharacter
			width={width}
			emotion={emotion}
			pose={pose}
			talk={talk}
			mouthState={mouthState}
			lineFrame={lineFrame}
			lookX={0.55}
			flipX
			seed={`guest-${guest.name}`}
			styleConfig={{
				hairColor: guest.hairColor || '#4c1d95',
				hairHighlight: '#7c3aed',
				hoodieColor: guest.shirtColor || '#0f766e',
				hoodieShadow: '#115e59',
				accentColor: '#38bdf8',
			}}
		/>
	</div>
);
