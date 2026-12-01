import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import type {Camera, CaptionPreset, Mood, Transition} from '../types.ts';

export type StylePack = {
	id: string;
	name: string;
	mood: Mood;
	captionPreset: CaptionPreset;
	cutCadenceSec: [number, number];
	preferredRecipes: string[];
	preferredCameras: Camera[];
	preferredTransitions: Transition[];
	beatSync: boolean;
	instructions: string;
	filePath: string;
};

const STYLES_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'styles');

const parseInlineArray = (raw: string): string[] =>
	raw
		.replace(/^\[|\]$/g, '')
		.split(',')
		.map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
		.filter(Boolean);

const parseMotionMarkdown = (raw: string, filePath: string): StylePack => {
	const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
	const fm = match ? match[1] : '';
	const body = (match ? match[2] : raw).trim();

	const kv: Record<string, string> = {};
	const lists: Record<string, string[]> = {};
	let currentListKey: string | null = null;

	for (const line of fm.split(/\r?\n/)) {
		const listItem = line.match(/^\s*-\s+(.+)$/);
		if (listItem && currentListKey) {
			lists[currentListKey] ??= [];
			lists[currentListKey].push(listItem[1].trim().replace(/^['"]|['"]$/g, ''));
			continue;
		}
		const pair = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
		if (!pair) continue;
		const key = pair[1];
		const val = pair[2].trim();
		if (!val) {
			currentListKey = key;
			lists[key] ??= [];
		} else if (val.startsWith('[') && val.endsWith(']')) {
			currentListKey = null;
			lists[key] = parseInlineArray(val);
		} else {
			currentListKey = null;
			kv[key] = val.replace(/^['"]|['"]$/g, '');
		}
	}

	const cadenceNums = (lists.cutCadenceSec ?? ['1.5', '2.3']).map((n) => Number(n)).filter((n) => !Number.isNaN(n));
	const cutCadenceSec: [number, number] = [cadenceNums[0] ?? 1.5, cadenceNums[1] ?? 2.3];

	return {
		id: kv.id || 'detective-noir',
		name: kv.name || kv.id || 'Style Pack',
		mood: (kv.mood as Mood) || 'mystery',
		captionPreset: (kv.captionPreset as CaptionPreset) || 'neon-pop',
		cutCadenceSec,
		preferredRecipes: lists.preferredRecipes ?? [],
		preferredCameras: (lists.preferredCameras ?? ['dolly-in', 'closeup']) as Camera[],
		preferredTransitions: (lists.preferredTransitions ?? ['slide', 'zoom']) as Transition[],
		beatSync: kv.beatSync !== 'false',
		instructions: body,
		filePath,
	};
};

export const stylesDir = () => STYLES_DIR;

export const listStylePacks = (): StylePack[] => {
	if (!existsSync(STYLES_DIR)) return [];
	return readdirSync(STYLES_DIR)
		.filter((f) => f.endsWith('.motion.md'))
		.sort()
		.map((f) => {
			const filePath = join(STYLES_DIR, f);
			return parseMotionMarkdown(readFileSync(filePath, 'utf8'), filePath);
		});
};

export const defaultStylePackIdForFormat = (formatId?: string): string => {
	switch (formatId) {
		case 'dark-psych':
			return 'psych-minimal';
		case 'bizarre-fact':
			return 'fact-punchy';
		case 'internet-lore':
			return 'internet-chaos';
		case 'weird-mystery':
		default:
			return 'detective-noir';
	}
};

export const loadStylePack = (idOrPath?: string | null, formatId?: string): StylePack => {
	const all = listStylePacks();
	if (idOrPath && existsSync(idOrPath)) {
		return parseMotionMarkdown(readFileSync(idOrPath, 'utf8'), idOrPath);
	}
	const targetId = idOrPath || defaultStylePackIdForFormat(formatId);
	const found = all.find((s) => s.id === targetId);
	if (found) return found;
	if (all[0]) return all[0];
	return {
		id: 'detective-noir',
		name: 'Detective Noir',
		mood: 'mystery',
		captionPreset: 'mystery-glow',
		cutCadenceSec: [1.8, 2.4],
		preferredRecipes: [],
		preferredCameras: ['dolly-in', 'closeup'],
		preferredTransitions: ['iris', 'whip-right'],
		beatSync: true,
		instructions: '',
		filePath: '',
	};
};
