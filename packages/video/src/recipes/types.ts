import type {Camera, Mood, Prop, SceneArchetype, Sfx, Transition, VisualData} from '../types.ts';

export type RecipeCategory =
	| 'hook'
	| 'setup'
	| 'evidence'
	| 'data'
	| 'compare'
	| 'dialogue'
	| 'explainer'
	| 'twist'
	| 'cta';

export type ShotRecipe = {
	id: string;
	name: string;
	category: RecipeCategory;
	scene: SceneArchetype;
	intent: string;
	pitfalls: string;
	defaultCamera: Camera;
	defaultTransition: Transition;
	defaultSfx: Sfx | 'none';
	preCutSfx?: 'riser' | 'whoosh-soft' | 'none';
	durationSec: [number, number];
	moods?: Mood[];
	sampleLabel?: string;
	sampleProps?: Prop[];
	sampleVisualData?: VisualData;
};
