// Viết kịch bản & Đạo diễn hình ảnh 2D (VideoSpec v2) dùng agy CLI gemini-3.8-flash-high
import type {Db} from '@viup/core';
import type {VideoSpec} from '@viup/video/types';
import {generateJson} from './agy.ts';
import type {Format} from './formats.ts';
import type {Source} from './source.ts';
import {iconNames, LIMITS} from './validate.ts';

export type Fact = {claim: string; evidence: string};
export type Subject = {name: string; scientificName?: string; where?: string};
export type Draft = {title: string; spec: VideoSpec; facts: Fact[]; covered: boolean; subject: Subject};

const MOODS = ['mystery', 'curious', 'eerie', 'funny', 'mindblown'];
const EMOTIONS = ['vui', 'buon', 'ngacnhien', 'binhthuong', 'nghingo', 'hoanghot'];
const POSES = ['idle', 'point', 'think', 'shock', 'shrug', 'whisper', 'mindblown', 'hold-prop'];
const CAMERAS = ['wide', 'closeup', 'pan-left', 'pan-right', 'zoom-punch', 'shake'];
const SCENES = [
	'hook-slam',
	'narrator-stage',
	'evidence-board',
	'map-pin',
	'timeline',
	'stat-reveal',
	'split-compare',
	'chat-bubble',
	'dialogue-stage',
	'object-spotlight',
	'mind-blown',
	'debate-cta',
];
const SFX = ['whoosh', 'pop', 'boing', 'ding', 'scratch', 'vine-boom', 'riser', 'glitch', 'typing', 'record-scratch', 'none'];

const SCHEMA = {
	type: 'object',
	properties: {
		title: {type: 'string', description: 'Tiêu đề TikTok ngắn, ≤ 70 ký tự, gợi tò mò cực mạnh, không hashtag'},
		hook: {type: 'string', description: `Chữ to 2 giây đầu, 2–5 từ, ≤ ${LIMITS.maxHook} ký tự`},
		mood: {type: 'string', enum: MOODS},
		guest: {
			type: 'object',
			description: 'Nhân vật phụ 2D xuất hiện khi có cảnh dialogue-stage (tuỳ chọn)',
			properties: {
				name: {type: 'string'},
				role: {type: 'string'},
				voice: {type: 'string', enum: ['nu', 'tram', 'be']},
				hairColor: {type: 'string'},
				shirtColor: {type: 'string'},
			},
			required: ['name', 'voice'],
		},
		lines: {
			type: 'array',
			items: {
				type: 'object',
				properties: {
					text: {type: 'string'},
					speaker: {type: 'string', enum: ['host', 'guest']},
					emotion: {type: 'string', enum: EMOTIONS},
					delivery: {type: 'string', description: 'Thẻ cảm xúc giọng đọc: "[hào hứng]" | "[thì thầm]" | "[nghiêm túc]" | "[cười]" | "[thở dài]" | ""'},
					pose: {type: 'string', enum: POSES},
					camera: {type: 'string', enum: CAMERAS},
					beats: {
						type: 'array',
						minItems: 1,
						maxItems: 3,
						items: {
							type: 'object',
							properties: {
								from: {type: 'string'},
								scene: {type: 'string', enum: SCENES},
								pose: {type: 'string', enum: POSES},
								camera: {type: 'string', enum: CAMERAS},
								sfx: {type: 'string', enum: SFX},
								label: {type: 'string'},
								props: {
									type: 'array',
									maxItems: 2,
									items: {
										type: 'object',
										properties: {icon: {type: 'string'}, count: {type: 'integer', minimum: 1, maximum: 9}},
										required: ['icon'],
									},
								},
								visualData: {
									type: 'object',
									properties: {
										badge: {type: 'string'},
										location: {type: 'string'},
										coords: {type: 'string'},
										ctaQuestion: {type: 'string'},
										cards: {
											type: 'array',
											maxItems: 4,
											items: {
												type: 'object',
												properties: {title: {type: 'string'}, note: {type: 'string'}, icon: {type: 'string'}},
												required: ['title'],
											},
										},
										stat: {
											type: 'object',
											properties: {
												value: {type: 'number'},
												unit: {type: 'string'},
												suffix: {type: 'string'},
												bars: {
													type: 'array',
													maxItems: 4,
													items: {
														type: 'object',
														properties: {label: {type: 'string'}, value: {type: 'number'}},
														required: ['label', 'value'],
													},
												},
											},
											required: ['value'],
										},
										compare: {
											type: 'object',
											properties: {
												leftTitle: {type: 'string'},
												leftText: {type: 'string'},
												leftIcon: {type: 'string'},
												rightTitle: {type: 'string'},
												rightText: {type: 'string'},
												rightIcon: {type: 'string'},
											},
											required: ['leftTitle', 'rightTitle'],
										},
										messages: {
											type: 'array',
											maxItems: 3,
											items: {
												type: 'object',
												properties: {sender: {type: 'string'}, text: {type: 'string'}, isSelf: {type: 'boolean'}},
												required: ['sender', 'text'],
											},
										},
									},
								},
							},
						},
					},
				},
				required: ['text', 'speaker', 'emotion', 'pose', 'camera', 'beats'],
			},
		},
		facts: {
			type: 'array',
			items: {
				type: 'object',
				properties: {claim: {type: 'string'}, evidence: {type: 'string'}},
				required: ['claim', 'evidence'],
			},
		},
		covered: {type: 'boolean', description: 'false nếu nguồn bắt buộc không có thông tin trả lời đúng chủ đề'},
		subject: {
			type: 'object',
			properties: {
				name: {type: 'string'},
				scientificName: {type: 'string'},
				where: {type: 'string'},
			},
			required: ['name'],
		},
	},
	required: ['covered', 'title', 'hook', 'mood', 'subject', 'lines', 'facts'],
};

const SYSTEM = `Bạn là Biên kịch & Đạo diễn Hình ảnh 2D cho kênh TikTok Gen Z Việt Nam (15–30 tuổi), chuyên kể những điều lạ, bí ẩn đời thực, tâm lý học và sự thật khó tin.
Host chính (speaker = "host") là một nhân vật người 2D cách điệu mặc hoodie tối giản, lanh lợi, sắc sảo, xưng "mình" hoặc không xưng, gọi người xem là "bạn".

CẤU TRÚC GIỮ CHÂN TIKTOK 45–60 GIÂY (8–14 câu, mỗi câu ≤ 22 chữ):
1. 0–3s Scroll-Stopper Hook (câu 1): Đánh thẳng vào nghịch lý, cảnh báo hoặc câu hỏi gây tò mò cực mạnh — TUYỆT ĐỐI không chào hỏi. Dùng scene "hook-slam", camera "zoom-punch", pose "shock" hoặc "whisper".
2. 3–15s Setup & Visual Metaphor: Đặt bối cảnh nhanh bằng "narrator-stage", "map-pin" hoặc "object-spotlight".
3. 15–35s Escalation (Leo thang): Mỗi 1.5–2.5 giây đổi cảnh / góc máy. Luân phiên đa dạng các scene:
   - "evidence-board": bảng ghim điều tra nối chỉ đỏ (điền visualData.cards: 2–4 manh mối ngắn)
   - "map-pin": bản đồ radar + tọa độ (điền visualData.location, visualData.coords)
   - "timeline": trục thời gian các mốc năm/sự kiện (điền visualData.cards: title = năm/mốc, note = sự kiện)
   - "stat-reveal": con số thống kê / biểu đồ cột (điền visualData.stat: value, unit/suffix, bars)
   - "split-compare": so sánh 2 vế Kỳ vọng vs Thực tế / Trước vs Sau (điền visualData.compare)
   - "chat-bubble": mô phỏng tin nhắn / bài đăng Reddit / comment TikTok (điền visualData.messages)
   - "dialogue-stage": đối thoại 2 người (khi có "guest")
   - "object-spotlight": phóng to vật thể + chú thích mũi tên (chọn props[].icon từ danh sách icon)
4. 35–50s Plot Twist ("Cú lật"): Chi tiết gây sốc/bất ngờ nhất -> dùng scene "mind-blown", camera "shake" hoặc "zoom-punch", sfx "vine-boom" hoặc "glitch".
5. 50–60s Comment-Bait CTA (câu cuối): Câu hỏi mở kích thích tranh luận (KHÔNG xin follow sáo rỗng) -> dùng scene "debate-cta", điền visualData.ctaQuestion.

QUY TẮC BEAT & ĐỒNG BỘ:
- Câu ≥ 11 chữ chia 2–3 beats. Beat đầu KHÔNG có "from"; mọi beat sau BẮT BUỘC có "from" = cụm 1–3 từ CHÉP Y NGUYÊN trong câu theo đúng thứ tự.
- Không lặp cùng 1 "scene" quá 2 beat liên tiếp.
- "delivery" dùng cho VieNeu-TTS: chỉ dùng một trong các thẻ "[hào hứng]", "[thì thầm]", "[nghiêm túc]", "[cười]", "[thở dài]" hoặc để trống "".
- "props[].icon" và "visualData...icon" PHẢI lấy đúng tên từ DANH SÁCH ICON bên dưới (nếu không cần icon minh họa thì bỏ trống mảng props).
- Trả về JSON đúng schema.`;

const sourceBlock = (sources: Source[]) =>
	sources.length
		? sources.map((s, i) => `--- NGUỒN ${i + 1}: ${s.title} (${s.url}) ---\n${s.text}`).join('\n\n')
		: '(không có nguồn ngoài)';

export type Feedback = {draft: Draft; problems: string[]};

export const writeScript = async (
	db: Db,
	{topic, format, sources, feedback}: {topic: string; format: Format; sources: Source[]; feedback?: Feedback},
): Promise<Draft> => {
	let prompt = `${format.writer}

CHỦ ĐỀ: ${topic}

${sourceBlock(sources)}

--- DANH SÁCH ICON (Fluent Emoji) ---
${iconNames().slice(0, 400).join(', ')}`;
	if (feedback) {
		prompt += `

--- BẢN NHÁP TRƯỚC (bị trả lại) ---
${JSON.stringify({title: feedback.draft.title, subject: feedback.draft.subject, ...feedback.draft.spec, facts: feedback.draft.facts})}

--- LỖI CẦN SỬA ---
${feedback.problems.map((p) => `- ${p}`).join('\n')}

Viết lại kịch bản, sửa HẾT các lỗi trên, giữ những phần tốt.`;
	}
	const out = await generateJson<{
		covered: boolean;
		title: string;
		hook: string;
		mood: VideoSpec['mood'];
		guest?: VideoSpec['guest'];
		subject?: Subject;
		lines: VideoSpec['lines'];
		facts: Fact[];
	}>(db, {
		tier: 'high',
		system: SYSTEM,
		prompt,
		schema: SCHEMA,
	});
	const {title, facts, covered, subject, ...spec} = out;
	if (!format.story) delete spec.guest;
	return {title: title.trim(), facts: facts ?? [], covered: covered !== false, subject: subject ?? {name: ''}, spec};
};
