import type {Db} from './db.ts';
import {channels, type FormatWeights} from './schema.ts';

export * from './db.ts';
export * from './queue.ts';
export * from './env.ts';
export * from './videos.ts';
export * as schema from './schema.ts';
export type {Channel, FormatWeights, Job} from './schema.ts';

export const DEFAULT_FORMATS: FormatWeights = {
	'weird-mystery': 0.3,
	'dark-psych': 0.25,
	'bizarre-fact': 0.25,
	'internet-lore': 0.2,
};

// Kênh mặc định cho TikTok Gen Z Studio
export const ensureDefaultChannel = async (db: Db) => {
	const existing = await db.select({id: channels.id}).from(channels).limit(1);
	if (existing.length) return;
	await db.insert(channels).values({
		name: 'Viup Studio',
		formats: DEFAULT_FORMATS,
		character: 'stylized-human',
		voice: 'vieneu-default',
		schedule: 'manual',
		videosPerDay: 3,
	});
};
