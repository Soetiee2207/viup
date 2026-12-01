// Lấy số liệu từ TikTok, lưu data/stats.json cho trang Thống kê trong app (npm run stats)
import {readStats, writeStats, type StatsSnapshot} from '@viup/core';
import {tiktokStats} from './tiktok.ts';

export const refreshStats = async (): Promise<StatsSnapshot> => {
	const prev = readStats();
	const snap: StatsSnapshot = {fetchedAt: new Date().toISOString(), items: [], errors: {}};
	try {
		snap.items.push(...(await tiktokStats()));
	} catch (e) {
		snap.errors.tiktok = (e as Error).message.slice(0, 300);
		snap.items.push(...(prev?.items.filter((i) => i.platform === 'tiktok') ?? []));
	}
	writeStats(snap);
	return snap;
};
