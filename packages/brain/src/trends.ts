// Multi-source crawler lấy chủ đề thật cho TikTok Gen Z:
// - Reddit posts (qua Arctic Shift API & RSS fallback)
// - Google Trends VN RSS + Google News VN (ngách chuyện lạ / tâm lý)
// - Wikipedia Unusual Articles
// - Scrape URL bất kỳ (Reddit post, Wikipedia, bài báo)
export type TrendOrigin = 'reddit' | 'google-trends' | 'google-news' | 'wikipedia' | 'web';

export type RawTrend = {
	origin: TrendOrigin;
	sourceLabel: string;
	pillarHint?: string;
	title: string;
	summary: string;
	url: string;
	publishedAt?: string;
};

const BROWSER_UA =
	'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const SUBREDDITS: {sub: string; pillar: string}[] = [
	{sub: 'UnresolvedMysteries', pillar: 'weird-mystery'},
	{sub: 'HighStrangeness', pillar: 'weird-mystery'},
	{sub: 'Glitch_in_the_Matrix', pillar: 'weird-mystery'},
	{sub: 'psychology', pillar: 'dark-psych'},
	{sub: 'todayilearned', pillar: 'bizarre-fact'},
	{sub: 'Damnthatsinteresting', pillar: 'bizarre-fact'},
	{sub: 'InternetMysteries', pillar: 'internet-lore'},
];

const GNEWS_QUERIES: {q: string; pillar: string}[] = [
	{q: 'bí ẩn khoa học hiện tượng lạ', pillar: 'weird-mystery'},
	{q: 'hiệu ứng tâm lý học não bộ', pillar: 'dark-psych'},
];

const decodeEntities = (s: string) =>
	s
		.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&apos;/g, "'")
		.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
		.replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)));

const stripHtml = (s: string) =>
	decodeEntities(s)
		.replace(/<script[\s\S]*?<\/script>/gi, ' ')
		.replace(/<style[\s\S]*?<\/style>/gi, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

const tagValue = (block: string, tag: string) => {
	const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
	return m ? m[1] : '';
};

const fetchText = async (url: string) => {
	const res = await fetch(url, {
		headers: {'user-agent': BROWSER_UA},
		signal: AbortSignal.timeout(15_000),
	});
	if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`);
	return res.text();
};

type ArcticPost = {
	title?: string;
	selftext?: string;
	url?: string;
	permalink?: string;
	score?: number;
	created_utc?: number;
	over_18?: boolean;
};

export const fetchRedditSub = async (sub: string, pillarHint?: string, limit = 8): Promise<RawTrend[]> => {
	const weekAgo = Math.floor(Date.now() / 1000) - 14 * 86_400;
	const apiUrl = `https://arctic-shift.photon-reddit.com/api/posts/search?subreddit=${encodeURIComponent(sub)}&limit=30&sort=desc&after=${weekAgo}`;
	const raw = await fetchText(apiUrl);
	const data = (JSON.parse(raw) as {data?: ArcticPost[]}).data ?? [];
	return data
		.filter((p) => !p.over_18 && p.title && p.selftext !== '[removed]' && p.selftext !== '[deleted]')
		.sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
		.slice(0, limit)
		.map((p) => {
			const cleanText = (p.selftext ?? '').replace(/\s+/g, ' ').trim();
			const url =
				p.url && !p.url.includes('redd.it') && !p.url.includes('reddit.com')
					? p.url
					: p.permalink
						? `https://www.reddit.com${p.permalink}`
						: `https://www.reddit.com/r/${sub}`;
			return {
				origin: 'reddit' as const,
				sourceLabel: `r/${sub}`,
				pillarHint,
				title: p.title!.trim(),
				summary: cleanText ? cleanText.slice(0, 600) : `Bài đăng r/${sub} (điểm ${p.score ?? 0})`,
				url,
				publishedAt: p.created_utc ? new Date(p.created_utc * 1000).toISOString() : undefined,
			};
		});
};

export const fetchGoogleTrendsVN = async (limit = 12): Promise<RawTrend[]> => {
	const xml = await fetchText('https://trends.google.com/trending/rss?geo=VN');
	const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, limit);
	return items
		.map((m) => {
			const b = m[1];
			const title = stripHtml(tagValue(b, 'title'));
			const traffic = stripHtml(tagValue(b, 'ht:approx_traffic'));
			const newsTitles = [...b.matchAll(/<ht:news_item_title>([\s\S]*?)<\/ht:news_item_title>/gi)]
				.map((x) => stripHtml(x[1]))
				.slice(0, 2);
			const newsUrl = stripHtml(tagValue(b, 'ht:news_item_url'));
			const pubDate = stripHtml(tagValue(b, 'pubDate'));
			return {
				origin: 'google-trends' as const,
				sourceLabel: `Google Trends VN${traffic ? ` (${traffic})` : ''}`,
				title,
				summary: newsTitles.join(' | ') || `Xu hướng tìm kiếm tại Việt Nam (${traffic || 'đang tăng'})`,
				url: newsUrl || 'https://trends.google.com/trending?geo=VN',
				publishedAt: pubDate || undefined,
			};
		})
		.filter((x) => x.title.length > 1);
};

export const fetchGoogleNewsVN = async (query: string, pillarHint?: string, limit = 6): Promise<RawTrend[]> => {
	const xml = await fetchText(
		`https://news.google.com/rss/search?q=${encodeURIComponent(`${query} when:14d`)}&hl=vi&gl=VN&ceid=VN:vi`,
	);
	const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, limit);
	return items
		.map((m) => {
			const b = m[1];
			const title = stripHtml(tagValue(b, 'title'));
			const link = stripHtml(tagValue(b, 'link'));
			const desc = stripHtml(tagValue(b, 'description'));
			const pubDate = stripHtml(tagValue(b, 'pubDate'));
			return {
				origin: 'google-news' as const,
				sourceLabel: `Google News VN (${query})`,
				pillarHint,
				title,
				summary: desc.slice(0, 400),
				url: link,
				publishedAt: pubDate || undefined,
			};
		})
		.filter((x) => x.title.length > 5 && x.url.startsWith('http'));
};

export const fetchWikipediaUnusual = async (limit = 12): Promise<RawTrend[]> => {
	const html = await fetchText('https://en.wikipedia.org/wiki/Wikipedia:Unusual_articles');
	const candidates: RawTrend[] = [];
	const rows = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
	for (const r of rows) {
		const cells = [...r[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)];
		if (cells.length < 2) continue;
		const link = cells[0][1].match(/<a[^>]+href="((?:https:\/\/en\.wikipedia\.org)?\/wiki\/[^":#]+)"[^>]*>([\s\S]*?)<\/a>/i);
		if (!link) continue;
		const title = stripHtml(link[2]);
		const desc = stripHtml(cells[1][1]);
		if (title.length < 3 || desc.length < 20) continue;
		const url = link[1].startsWith('http') ? link[1] : `https://en.wikipedia.org${link[1]}`;
		candidates.push({
			origin: 'wikipedia',
			sourceLabel: 'Wikipedia Unusual',
			pillarHint: 'bizarre-fact',
			title,
			summary: desc.slice(0, 400),
			url,
		});
	}
	for (let i = candidates.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[candidates[i], candidates[j]] = [candidates[j], candidates[i]];
	}
	return candidates.slice(0, limit);
};

export const crawlTrends = async (opts: {pillar?: string; perSource?: number} = {}): Promise<{items: RawTrend[]; errors: string[]}> => {
	const perSource = opts.perSource ?? 6;
	const subs = opts.pillar ? SUBREDDITS.filter((s) => s.pillar === opts.pillar) : SUBREDDITS;
	const gnews = opts.pillar ? GNEWS_QUERIES.filter((g) => g.pillar === opts.pillar) : GNEWS_QUERIES;
	const tasks: Promise<RawTrend[]>[] = [
		...subs.map((s) => fetchRedditSub(s.sub, s.pillar, perSource)),
		...gnews.map((g) => fetchGoogleNewsVN(g.q, g.pillar, perSource)),
		fetchGoogleTrendsVN(perSource + 4),
		fetchWikipediaUnusual(perSource + 4),
	];
	const settled = await Promise.allSettled(tasks);
	const items: RawTrend[] = [];
	const errors: string[] = [];
	for (const r of settled) {
		if (r.status === 'fulfilled') items.push(...r.value);
		else errors.push(r.reason instanceof Error ? r.reason.message : String(r.reason));
	}
	return {items, errors};
};

// Scrape nội dung từ 1 URL bất kỳ (Reddit post, Wikipedia, hoặc bài báo)
export const scrapeUrl = async (rawUrl: string): Promise<{title: string; url: string; text: string}> => {
	const parsed = new URL(rawUrl);
	if (parsed.hostname.includes('reddit.com')) {
		const m = parsed.pathname.match(/\/comments\/([a-z0-9]+)/i);
		if (m) {
			try {
				const raw = await fetchText(`https://arctic-shift.photon-reddit.com/api/posts/ids?ids=${m[1]}`);
				const post = (JSON.parse(raw) as {data?: ArcticPost[]}).data?.[0];
				if (post?.title) {
					return {
						title: post.title,
						url: rawUrl,
						text: `${post.title}\n\n${post.selftext ?? ''}`.slice(0, 12_000),
					};
				}
			} catch {}
		}
	}

	const html = await fetchText(rawUrl);
	const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
	const title = titleMatch ? stripHtml(titleMatch[1]) : rawUrl;
	const mainMatch = html.match(/<(?:article|main)[^>]*>([\s\S]*?)<\/(?:article|main)>/i);
	const bodyHtml = mainMatch ? mainMatch[1] : html;
	const paragraphs = [...bodyHtml.matchAll(/<(?:p|li|h2|h3)[^>]*>([\s\S]*?)<\/(?:p|li|h2|h3)>/gi)]
		.map((m) => stripHtml(m[1]))
		.filter((t) => t.length > 25);
	const text = (paragraphs.length ? paragraphs.join('\n') : stripHtml(bodyHtml)).slice(0, 14_000);
	return {title, url: rawUrl, text};
};
