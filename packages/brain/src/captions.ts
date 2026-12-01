// Caption + hashtag tối ưu cho TikTok Gen Z.
import type {Db} from '@viup/core';
import {generateJson} from './agy.ts';

const NICHE: Record<string, string[]> = {
	'weird-mystery': ['#bian', '#chuyenla'],
	'dark-psych': ['#tamlyhoc', '#genz'],
	'bizarre-fact': ['#suthatthuvi', '#kienthuc'],
	'internet-lore': ['#chuyenlamang', '#khampha'],
};

const DEFAULT_QUESTION: Record<string, string> = {
	'weird-mystery': 'Bạn giải thích chuyện này sao? 👇',
	'dark-psych': 'Bạn có từng bị vậy không? 👇',
	'bizarre-fact': 'Nghe có giống bịa không? 👇',
	'internet-lore': 'Bạn nghĩ sao về chuyện này? 👇',
};

export const toHashtag = (s: string) => {
	const t = s
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/đ/g, 'd')
		.replace(/Đ/g, 'd')
		.toLowerCase()
		.replace(/[^a-z0-9]/g, '');
	return t.length >= 3 && t.length <= 24 ? `#${t}` : '';
};

export type Hooks = {hashtags: string[]; question: string};

export const suggestHooks = async (db: Db, opts: {title: string; topic: string; format: string}): Promise<Hooks> => {
	try {
		const out = await generateJson<{hashtags: string[]; question: string}>(db, {
			tier: 'low',
			system: 'Bạn làm SEO cho video TikTok tiếng Việt nhắm vào khán giả Gen Z (15–30 tuổi), ngách điều kỳ lạ & tâm lý thú vị.',
			prompt: `Video: "${opts.title}" (chủ đề: ${opts.topic}; trụ cột: ${opts.format}).
Cho:
- hashtags: 3 cụm từ tiếng Việt CÓ DẤU, mỗi cụm 1–3 chữ, là thứ người xem gõ tìm trên TikTok khi muốn xem đúng chủ đề này. Không dùng từ chung chung như xu hướng, viral, fyp, trending.
- question: 1 câu hỏi ngắn (≤ 60 ký tự) kích thích người xem bình luận tranh luận, không lặp tiêu đề, không emoji.`,
			schema: {
				type: 'object',
				properties: {
					hashtags: {type: 'array', items: {type: 'string'}},
					question: {type: 'string'},
				},
				required: ['hashtags', 'question'],
			},
		});
		return {
			hashtags: out.hashtags.map(toHashtag).filter(Boolean),
			question: out.question.replace(/\p{Extended_Pictographic}/gu, '').trim().slice(0, 80),
		};
	} catch (e) {
		console.warn(`  (không gợi ý được hashtag: ${(e as Error).message.slice(0, 120)} — dùng mặc định)`);
		return {hashtags: [], question: ''};
	}
};

const GENERIC = new Set(['#fyp', '#foryou', '#viral', '#xuhuong', '#trending', '#shorts']);

export const captionText = (v: {day: string; topic: string; format: string; title: string; script: string; hooks: Hooks; about?: string}) => {
	const niche = NICHE[v.format] ?? [];
	const topical = [...new Set(v.hooks.hashtags)].filter((t) => !GENERIC.has(t) && !niche.includes(t)).slice(0, 3);
	const q = v.hooks.question.replace(/[\s.]+$/, '');
	const question = q ? `${/[?!]$/.test(q) ? q : `${q}?`} 👇` : DEFAULT_QUESTION[v.format] || '';
	const social = [...topical, ...niche, '#xuhuong'].slice(0, 6).join(' ');
	const ytTitle = /#shorts\b/i.test(v.title) ? v.title.slice(0, 100) : `${v.title.slice(0, 92).trim()} #Shorts`;
	const ytTags = [...topical, ...niche, '#Shorts'].slice(0, 5).join(' ');
	return `Ngày đăng: ${v.day}
Chủ đề: ${v.topic}
Định dạng: ${v.format}

Tiêu đề:
${v.title}

TikTok (caption):
${v.title} ${question}
${social}

YouTube Shorts (tiêu đề):
${ytTitle}

YouTube Shorts (mô tả):
${v.title} ${question} ${ytTags}

Lời thoại:
${v.script}${v.about ? `\n\n${v.about}` : ''}

Nhớ bật nhãn "nội dung do AI tạo" khi đăng TikTok.
`;
};
