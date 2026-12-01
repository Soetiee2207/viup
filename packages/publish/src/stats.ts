// Lấy số liệu từ TikTok & YouTube Shorts, lưu data/stats.json cho trang Thống kê trong app (npm run stats)
import {readStats, writeStats, type StatsSnapshot} from '@viup/core';
import {tiktokStats} from './tiktok.ts';
import {youtubeStats} from './youtube.ts';

export const refreshStats = async (): Promise<StatsSnapshot> => {
	const prev = readStats();
	const snap: StatsSnapshot = {fetchedAt: new Date().toISOString(), items: [], errors: {}};

	const [ttRes, ytRes] = await Promise.allSettled([tiktokStats(), youtubeStats()]);

	if (ttRes.status === 'fulfilled') {
		snap.items.push(...ttRes.value);
	} else {
		snap.errors.tiktok = (ttRes.reason as Error).message.slice(0, 300);
		snap.items.push(...(prev?.items.filter((i) => i.platform === 'tiktok') ?? []));
	}

	if (ytRes.status === 'fulfilled') {
		snap.items.push(...ytRes.value);
	} else {
		snap.errors.youtube = (ytRes.reason as Error).message.slice(0, 300);
		snap.items.push(...(prev?.items.filter((i) => i.platform === 'youtube') ?? []));
	}

	writeStats(snap);
	return snap;
};
