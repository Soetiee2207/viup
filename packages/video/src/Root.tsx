import React from 'react';
import {Composition, staticFile} from 'remotion';
import {Short, shortSchema} from './Short';
import type {Manifest} from './types';

export const RemotionRoot: React.FC = () => (
	<Composition
		id="Short"
		component={Short}
		schema={shortSchema}
		defaultProps={{
			music: 'music/mystery.mp3',
			musicVolume: 0.4,
			sfxVolume: 0.8,
			showSafeZone: false,
		}}
		width={1080}
		height={1920}
		fps={30}
		durationInFrames={300}
		calculateMetadata={async ({props}) => {
			const passedManifest = (props as {manifest?: Manifest}).manifest;
			if (passedManifest) {
				return {
					fps: passedManifest.fps,
					durationInFrames: Math.ceil((passedManifest.duration + 0.8) * passedManifest.fps),
					props,
				};
			}
			const res = await fetch(staticFile('manifest.json'));
			if (!res.ok) throw new Error('Chưa có public/manifest.json — hãy chạy "npm run voice -- spec.json" trước');
			const manifest = (await res.json()) as Manifest;
			return {
				fps: manifest.fps,
				durationInFrames: Math.ceil((manifest.duration + 0.8) * manifest.fps),
				props: {...props, manifest},
			};
		}}
	/>
);
