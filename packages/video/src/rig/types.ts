import type {Emotion, MouthState, Pose} from '../types';

export type EyeExpression = 'normal' | 'surprised' | 'skeptical' | 'sideeye' | 'x-eyes' | 'sparkle' | 'closed';

export type HostStyle = {
	skinColor: string;
	skinShadow: string;
	hairColor: string;
	hairHighlight: string;
	hoodieColor: string;
	hoodieShadow: string;
	accentColor: string;
	eyeColor: string;
};

export const DEFAULT_HOST_STYLE: HostStyle = {
	skinColor: '#fbd8c4',
	skinShadow: '#eab59a',
	hairColor: '#1e1b2e',
	hairHighlight: '#3b355c',
	hoodieColor: '#2a3352',
	hoodieShadow: '#1b2238',
	accentColor: '#f5b841',
	eyeColor: '#1e293b',
};

export const eyeExprForEmotion = (emotion: Emotion, pose: Pose, blinking: boolean): EyeExpression => {
	if (blinking) return 'closed';
	if (pose === 'mindblown' || emotion === 'hoanghot') return 'surprised';
	if (pose === 'think' || emotion === 'nghingo') return 'skeptical';
	if (pose === 'whisper') return 'sideeye';
	if (emotion === 'ngacnhien') return 'surprised';
	if (emotion === 'vui') return 'sparkle';
	if (emotion === 'buon') return 'sideeye';
	return 'normal';
};

export const mouthStateFromTalk = (talk: number, forced?: MouthState): MouthState => {
	if (forced) return forced;
	if (talk < 0.08) return 'closed';
	if (talk < 0.28) return 'small';
	if (talk < 0.58) return 'medium';
	return 'wide';
};
