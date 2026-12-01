// Client-safe constants and types shared across Client and Server components.

export const PLATFORMS = ['tiktok', 'youtube'] as const;
export type Platform = (typeof PLATFORMS)[number];
export const PLATFORM_LABEL: Record<Platform, string> = {tiktok: 'TikTok', youtube: 'YouTube Shorts'};

export const PILLARS = [
	{id: 'weird-mystery', label: 'Bí ẩn đời thực'},
	{id: 'dark-psych', label: 'Tâm lý học Gen Z'},
	{id: 'bizarre-fact', label: 'Sự thật nghe như bịa'},
	{id: 'internet-lore', label: 'Chuyện lạ Internet'},
] as const;

export const PILLAR_LABEL: Record<string, string> = Object.fromEntries(PILLARS.map((p) => [p.id, p.label]));

export const minQaScore = (qaReport: unknown): number | null => {
	if (!qaReport || typeof qaReport !== 'object') return null;
	const latest = Array.isArray(qaReport) ? qaReport.at(-1) : qaReport;
	if (!latest || typeof latest !== 'object') return null;
	const obj = latest as {scores?: Record<string, unknown>; qa?: {scores?: Record<string, unknown>}};
	const scores = obj.qa?.scores ?? obj.scores;
	if (!scores || typeof scores !== 'object') return null;
	const vals = Object.values(scores).filter((v): v is number => typeof v === 'number');
	return vals.length > 0 ? Math.min(...vals) : null;
};
