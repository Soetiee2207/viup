// Tìm & chấm điểm ý tưởng viral Gen Z từ nguồn thật (Reddit, Google Trends VN, Wikipedia Unusual) + luồng chủ đề/link -> 3 góc kịch bản.
import {createHash} from 'node:crypto';
import {and, desc, eq, inArray} from 'drizzle-orm';
import {ensureDefaultChannel, schema, type Db} from '@viup/core';
import {generateJson} from './agy.ts';
import {FORMATS, getFormat} from './formats.ts';
import {findSource, sourceFromText, type Source} from './source.ts';
import {crawlTrends, scrapeUrl, type RawTrend} from './trends.ts';

export const fingerprint = (topic: string) =>
	createHash('sha1')
		.update(topic.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim())
		.digest('hex');

const tokens = (s: string) => new Set(s.toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1));
const similar = (a: string, b: string) => {
	const x = tokens(a);
	const y = tokens(b);
	const inter = [...x].filter((w) => y.has(w)).length;
	return inter / Math.min(x.size, y.size || 1);
};
const isDuplicate = (title: string, existing: string[]) => existing.some((e) => similar(title, e) >= 0.65);

type Candidate = {
	title: string;
	angle: string;
	hook: string;
	sourceIndex: number;
	curiosity_gap: number;
	visual_potential: number;
	debate_trigger: number;
	safety: number;
};

const DISCOVER_SCHEMA = {
	type: 'object',
	properties: {
		ideas: {
			type: 'array',
			items: {
				type: 'object',
				properties: {
					title: {type: 'string', description: 'Chủ đề video TikTok tiếng Việt 5–12 chữ, đánh vào tò mò'},
					angle: {type: 'string', description: 'Góc khai thác bất ngờ / cú twist sẽ kể (1–2 câu)'},
					hook: {type: 'string', description: 'Câu hook mở đầu 3 giây đầu (≤ 14 chữ)'},
					sourceIndex: {type: 'integer', description: 'Chỉ số (1-based) của nguồn gốc tương ứng trong danh sách; 0 nếu tổng hợp'},
					curiosity_gap: {type: 'integer', minimum: 1, maximum: 5, description: 'Mức độ gây tò mò khiến Gen Z dừng lướt 3s đầu'},
					visual_potential: {type: 'integer', minimum: 1, maximum: 5, description: 'Khả năng minh họa sinh động bằng nhân vật & cảnh 2D'},
					debate_trigger: {type: 'integer', minimum: 1, maximum: 5, description: 'Khả năng kích thích Gen Z bình luận tranh luận'},
					safety: {type: 'integer', minimum: 1, maximum: 5, description: '5 = hoàn toàn an toàn TikTok; <5 nếu dính chính trị, y khoa, công kích'},
				},
				required: ['title', 'angle', 'hook', 'sourceIndex', 'curiosity_gap', 'visual_potential', 'debate_trigger', 'safety'],
			},
		},
	},
	required: ['ideas'],
};

const scoreCandidate = (c: Candidate) =>
	c.safety < 5 || c.visual_potential < 3 ? 0 : c.curiosity_gap * 1.5 + c.visual_potential + c.debate_trigger * 1.2;

const pickRawForFormat = (items: RawTrend[], formatId: string, max = 18) => {
	const matched = items.filter((i) => i.pillarHint === formatId);
	const general = items.filter((i) => i.origin === 'google-trends' || (i.pillarHint && i.pillarHint !== formatId));
	return [...matched.slice(0, 12), ...general.slice(0, Math.max(4, max - matched.length))].slice(0, max);
};

export const discoverIdeas = async (db: Db, opts: {format: string; count?: number; rawTrends?: RawTrend[]}) => {
	const format = getFormat(opts.format);
	await ensureDefaultChannel(db);
	const [channel] = await db.select().from(schema.channels).limit(1);
	const existing = (
		await db
			.select({title: schema.ideas.title})
			.from(schema.ideas)
			.where(eq(schema.ideas.channelId, channel.id))
			.orderBy(desc(schema.ideas.id))
			.limit(300)
	).map((r) => r.title);

	let pool = opts.rawTrends;
	if (!pool) {
		const crawled = await crawlTrends({pillar: format.id, perSource: 6});
		pool = crawled.items;
	}
	const raw = pickRawForFormat(pool, format.id, 18);
	const rawBlock = raw.length
		? raw.map((r, idx) => `[${idx + 1}] (${r.sourceLabel}) ${r.title}\n   ${r.summary}\n   URL: ${r.url}`).join('\n')
		: '(Không crawl được dữ liệu trực tuyến — tự đề xuất các chủ đề đời thực thật sự nổi tiếng và có cơ sở)';

	const out = await generateJson<{ideas: Candidate[]}>(db, {
		tier: 'medium',
		system: `Bạn là Giám đốc Sáng tạo nội dung TikTok Gen Z Việt Nam (15–30 tuổi), chuyên ngách "Những điều lạ".
${format.writer}
Nhiệm vụ: từ danh sách tin/bài thật (Reddit, Google Trends VN, Wikipedia Unusual), chọn lọc, Việt hóa tự nhiên và biến thành ý tưởng video 45–60s cực cuốn.
Loại bỏ tin chính trị, tin giật gân bạo lực, người thật còn sống nhạy cảm. Chỉ giữ những chủ đề có "curiosity_gap" mạnh, dễ kể bằng hoạt hình 2D và kích thích bình luận.`,
		prompt: `Trụ cột mục tiêu: ${format.id} (${format.label})
Hãy chọn và chuyển thể thành ${opts.count ?? 8} ý tưởng xuất sắc nhất.

NGUỒN DỮ LIỆU THẬT MỚI QUÉT:
${rawBlock}

ĐÃ LÀM / ĐÃ CÓ (không lặp lại):
${existing.slice(0, 120).join('\n') || '(chưa có)'}`,
		schema: DISCOVER_SCHEMA,
	});

	let added = 0;
	const seen = [...existing];
	for (const c of out.ideas) {
		const title = c.title.trim().replace(/[.!]+$/, '');
		const s = scoreCandidate(c);
		if (!title || s === 0 || isDuplicate(title, seen)) continue;
		seen.push(title);
		const src = c.sourceIndex > 0 ? raw[c.sourceIndex - 1] : undefined;
		const rows = await db
			.insert(schema.ideas)
			.values({
				channelId: channel.id,
				format: format.id,
				title,
				summary: `${c.hook ? `Hook: "${c.hook}" — ` : ''}${c.angle}`,
				sourceUrl: src?.url ?? null,
				sourceText: src ? `${src.title}\n${src.summary}` : null,
				fingerprint: fingerprint(title),
				score: s,
			})
			.onConflictDoNothing()
			.returning({id: schema.ideas.id});
		added += rows.length;
	}
	return added;
};

export type ProposedAngle = {
	title: string;
	pillar: string;
	hook: string;
	angle: string;
	visualPlan: string;
	curiosityGap: number;
};

const ANGLES_SCHEMA = {
	type: 'object',
	properties: {
		subjectSummary: {type: 'string', description: 'Tóm tắt ngắn gọn thông tin cốt lõi của nguồn/chủ đề (2–3 câu)'},
		angles: {
			type: 'array',
			minItems: 3,
			maxItems: 3,
			items: {
				type: 'object',
				properties: {
					title: {type: 'string', description: 'Tên góc khai thác / tiêu đề TikTok ngắn gọn'},
					pillar: {type: 'string', enum: Object.keys(FORMATS)},
					hook: {type: 'string', description: 'Câu mở đầu 3 giây đầu cực gắt'},
					angle: {type: 'string', description: 'Hướng dẫn dắt & cú twist chính của kịch bản'},
					visualPlan: {type: 'string', description: 'Ý tưởng minh họa 2D chủ đạo (bản đồ, bảng chứng cứ, đối thoại, so sánh...)'},
					curiosityGap: {type: 'integer', minimum: 1, maximum: 5},
				},
				required: ['title', 'pillar', 'hook', 'angle', 'visualPlan', 'curiosityGap'],
			},
		},
	},
	required: ['subjectSummary', 'angles'],
};

// Task 3.3: Đưa 1 từ khóa, câu hỏi lạ hoặc URL bất kỳ -> scrape + đối chiếu nguồn -> đề xuất 3 hướng kịch bản
export const proposeAnglesFromInput = async (
	db: Db,
	input: string,
	preferredPillar?: string,
): Promise<{input: string; isUrl: boolean; sources: Source[]; subjectSummary: string; angles: ProposedAngle[]}> => {
	const trimmed = input.trim();
	const isUrl = /^https?:\/\//i.test(trimmed);
	const sources: Source[] = [];

	if (isUrl) {
		const scraped = await scrapeUrl(trimmed);
		sources.push({title: scraped.title, url: scraped.url, text: scraped.text});
		// Thử tìm thêm Wikipedia nếu tiêu đề hợp lệ để đối chiếu
		if (scraped.title && !trimmed.includes('wikipedia.org')) {
			try {
				const wiki = await findSource(db, scraped.title.slice(0, 80));
				sources.push(...wiki.slice(0, 1));
			} catch {}
		}
	} else {
		try {
			const wiki = await findSource(db, trimmed);
			sources.push(...wiki);
		} catch {}
		if (sources.length === 0) {
			sources.push(...sourceFromText(`Chủ đề người dùng yêu cầu: ${trimmed}`, 'user-topic'));
		}
	}

	const sourceText = sources.map((s, i) => `--- NGUỒN ${i + 1}: ${s.title} (${s.url}) ---\n${s.text.slice(0, 6000)}`).join('\n\n');
	const out = await generateJson<{subjectSummary: string; angles: ProposedAngle[]}>(db, {
		tier: 'medium',
		system: `Bạn là biên kịch TikTok Gen Z. Từ chủ đề hoặc bài viết người dùng đưa vào, hãy phân tích nguồn và đề xuất đúng 3 hướng tiếp cận kịch bản khác nhau (ví dụ: 1 hướng điều tra bí ẩn, 1 hướng tâm lý/giải thích cơ chế, 1 hướng cú twist gây sốc).`,
		prompt: `YÊU CẦU ĐẦU VÀO: ${trimmed}
${preferredPillar ? `TRỤ CỘT ƯU TIÊN: ${preferredPillar}` : ''}

${sourceText}`,
		schema: ANGLES_SCHEMA,
	});

	return {input: trimmed, isUrl, sources, subjectSummary: out.subjectSummary, angles: out.angles};
};

export const planFormats = (weights: Record<string, number>, n: number) => {
	const entries = Object.entries(weights);
	const total = entries.reduce((s, [, w]) => s + w, 0) || 1;
	const alloc = entries.map(([f, w]) => ({f, exact: (w / total) * n, k: Math.floor((w / total) * n)}));
	let left = n - alloc.reduce((s, a) => s + a.k, 0);
	for (const a of [...alloc].sort((x, y) => y.exact - y.k - (x.exact - x.k))) if (left-- > 0) a.k++;
	return Object.fromEntries(alloc.map((a) => [a.f, a.k]));
};

export const nextIdea = async (db: Db, format: string) => {
	const pick = () =>
		db
			.select()
			.from(schema.ideas)
			.where(and(eq(schema.ideas.format, format), eq(schema.ideas.status, 'new')))
			.orderBy(desc(schema.ideas.score), desc(schema.ideas.id))
			.limit(1);
	let [idea] = await pick();
	if (!idea) {
		await discoverIdeas(db, {format});
		[idea] = await pick();
	}
	if (!idea) return null;
	await db.update(schema.ideas).set({status: 'selected'}).where(eq(schema.ideas.id, idea.id));
	return idea;
};

export const listIdeas = (db: Db) =>
	db
		.select()
		.from(schema.ideas)
		.where(inArray(schema.ideas.status, ['new', 'selected']))
		.orderBy(schema.ideas.format, desc(schema.ideas.score));
