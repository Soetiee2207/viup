// VideoSpec v3 — Hợp đồng dữ liệu giữa @viup/brain và @viup/video (100% 2D/2.5D thuần code, tương thích ngược v2).

export type Mood = 'mystery' | 'curious' | 'eerie' | 'funny' | 'mindblown';

export type Emotion = 'vui' | 'buon' | 'ngacnhien' | 'binhthuong' | 'nghingo' | 'hoanghot';

export type Pose = 'idle' | 'point' | 'think' | 'shock' | 'shrug' | 'whisper' | 'mindblown' | 'hold-prop';

export type Camera =
	| 'wide'
	| 'closeup'
	| 'pan-left'
	| 'pan-right'
	| 'zoom-punch'
	| 'shake'
	| 'dolly-in'
	| 'dolly-out'
	| 'dutch-tilt'
	| 'whip-push'
	| 'handheld-breath';

export type SceneArchetype =
	| 'hook-slam'
	| 'narrator-stage'
	| 'evidence-board'
	| 'map-pin'
	| 'timeline'
	| 'stat-reveal'
	| 'split-compare'
	| 'chat-bubble'
	| 'dialogue-stage'
	| 'object-spotlight'
	| 'mind-blown'
	| 'debate-cta'
	| 'flow-diagram'
	| 'meter-gauge'
	| 'spotlight-redact';

export type Speaker = 'host' | 'guest' | 'crab';

export type Bg = 'burst' | 'speedlines' | 'bokeh' | 'gloom' | 'grid' | 'spotlight';

export type Sfx =
	| 'whoosh'
	| 'whoosh-soft'
	| 'pop'
	| 'boing'
	| 'ding'
	| 'scratch'
	| 'vine-boom'
	| 'sub-drop'
	| 'riser'
	| 'glitch'
	| 'typing'
	| 'record-scratch'
	| 'shutter'
	| 'tick'
	| 'radar-ping'
	| 'paper-slide';

export type Transition =
	| 'slide'
	| 'zoom'
	| 'flash'
	| 'spin'
	| 'cut'
	| 'whip-left'
	| 'whip-right'
	| 'iris'
	| 'glitch-cut'
	| 'wipe-up';

export type CaptionPreset = 'neon-pop' | 'box-highlight' | 'mystery-glow' | 'comic-slam';

export type MouthState = 'closed' | 'small' | 'medium' | 'wide';

export type Prop = {
	icon: string;
	count?: number;
};

export type Guest = {
	name: string;
	role?: string;
	voice?: 'nu' | 'tram' | 'be';
	hairColor?: string;
	shirtColor?: string;
	icon?: string;
};

export type EvidenceCard = {title: string; note?: string; icon?: string; cueWord?: string};
export type StatBar = {label: string; value: number; cueWord?: string};
export type ChatMessage = {sender: string; text: string; isSelf?: boolean; cueWord?: string};
export type FlowStep = {title: string; note?: string; icon?: string; cueWord?: string};
export type MeterData = {label: string; value: number; max?: number; unit?: string; levelText?: string};
export type DossierLine = {text: string; redacted?: boolean; cueWord?: string};
export type DossierData = {header?: string; lines: DossierLine[]};

export type VisualData = {
	badge?: string;
	cards?: EvidenceCard[];
	location?: string;
	coords?: string;
	stat?: {
		value: number;
		unit?: string;
		suffix?: string;
		bars?: StatBar[];
	};
	compare?: {
		leftTitle: string;
		leftText?: string;
		leftIcon?: string;
		rightTitle: string;
		rightText?: string;
		rightIcon?: string;
	};
	messages?: ChatMessage[];
	flowSteps?: FlowStep[];
	meter?: MeterData;
	dossier?: DossierData;
	ctaQuestion?: string;
};

export type BeatLighting = {
	accent?: string;
	spotlight?: boolean;
	rim?: boolean;
};

export type Beat = {
	from?: string;
	recipe?: string;
	scene?: SceneArchetype;
	pose?: Pose;
	camera?: Camera;
	props?: Prop[];
	label?: string;
	bg?: Bg;
	transition?: Transition;
	sfx?: Sfx | 'none';
	preCutSfx?: 'riser' | 'whoosh-soft' | 'none';
	lighting?: BeatLighting;
	visualData?: VisualData;
};

export type BeatGrid = {
	mood?: string;
	bpm: number;
	beatSec: number;
	barSec: number;
	loopDurationSec: number;
	beats: number[];
	downbeats: number[];
};

export type Word = {
	text: string;
	start: number;
	end: number;
};

export type Line = {
	text: string;
	emotion: Emotion;
	delivery?: string;
	speaker?: Speaker;
	pose?: Pose;
	camera?: Camera;
	start: number;
	end: number;
	words: Word[];
	beats?: Beat[];
};

export type Manifest = {
	fps: number;
	duration: number;
	title?: string | null;
	hook?: string | null;
	mood?: Mood | null;
	music?: string | null;
	stylePack?: string | null;
	captionPreset?: CaptionPreset | null;
	beatSync?: boolean | null;
	beatGrid?: BeatGrid | null;
	guest?: Guest | null;
	lines: Line[];
	envelope: number[];
	mouth?: MouthState[];
};

export type SpecLine = {
	text: string;
	emotion?: Emotion;
	delivery?: string;
	speaker?: Speaker;
	pose?: Pose;
	camera?: Camera;
	beats?: Beat[];
};

export type VideoSpec = {
	title?: string;
	hook?: string;
	mood?: Mood;
	music?: string;
	stylePack?: string;
	captionPreset?: CaptionPreset;
	beatSync?: boolean;
	guest?: Guest;
	lines: SpecLine[];
};
