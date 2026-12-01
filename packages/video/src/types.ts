// VideoSpec v2 — Hợp đồng dữ liệu giữa @viup/brain và @viup/video (100% 2D thuần code).

export type Mood = 'mystery' | 'curious' | 'eerie' | 'funny' | 'mindblown';

export type Emotion = 'vui' | 'buon' | 'ngacnhien' | 'binhthuong' | 'nghingo' | 'hoanghot';

export type Pose = 'idle' | 'point' | 'think' | 'shock' | 'shrug' | 'whisper' | 'mindblown' | 'hold-prop';

export type Camera = 'wide' | 'closeup' | 'pan-left' | 'pan-right' | 'zoom-punch' | 'shake';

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
	| 'debate-cta';

export type Speaker = 'host' | 'guest' | 'crab';

export type Bg = 'burst' | 'speedlines' | 'bokeh' | 'gloom' | 'grid' | 'spotlight';

export type Sfx =
	| 'whoosh'
	| 'pop'
	| 'boing'
	| 'ding'
	| 'scratch'
	| 'vine-boom'
	| 'riser'
	| 'glitch'
	| 'typing'
	| 'record-scratch';

export type Transition = 'slide' | 'zoom' | 'flash' | 'spin' | 'cut';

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

export type EvidenceCard = {title: string; note?: string; icon?: string};
export type StatBar = {label: string; value: number};
export type ChatMessage = {sender: string; text: string; isSelf?: boolean};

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
	ctaQuestion?: string;
};

export type Beat = {
	from?: string;
	scene?: SceneArchetype;
	pose?: Pose;
	camera?: Camera;
	props?: Prop[];
	label?: string;
	bg?: Bg;
	transition?: Transition;
	sfx?: Sfx | 'none';
	visualData?: VisualData;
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
	guest?: Guest;
	lines: SpecLine[];
};
