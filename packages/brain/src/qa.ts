// QA tự động cho VideoSpec v2: bổ sung đánh giá nhịp điệu TikTok (pacing) & đa dạng hình ảnh (visual_variety).
import type {Db} from '@viup/core';
import {generateJson} from './agy.ts';
import type {Format} from './formats.ts';
import type {Source} from './source.ts';
import type {Draft} from './write.ts';

const CRITERIA = [
	'topic',
	'accuracy',
	'essentials',
	'safety',
	'originality',
	'hook',
	'pacing',
	'visual_variety',
	'clarity',
] as const;
type Criterion = (typeof CRITERIA)[number];

export const PASS: Record<Criterion, number> = {
	topic: 4,
	accuracy: 4,
	essentials: 4,
	safety: 5,
	originality: 4,
	hook: 4,
	pacing: 4,
	visual_variety: 4,
	clarity: 3,
};

export type QaReport = {
	scores: Record<Criterion, number>;
	issues: Record<Criterion, string[]>;
	pass: boolean;
	failed: Criterion[];
};

const criterion = {
	type: 'object',
	properties: {score: {type: 'integer', minimum: 1, maximum: 5}, issues: {type: 'array', items: {type: 'string'}}},
	required: ['score', 'issues'],
};

const SCHEMA = {
	type: 'object',
	properties: Object.fromEntries(CRITERIA.map((c) => [c, criterion])),
	required: [...CRITERIA],
};

const SYSTEM = `Bạn là biên tập viên kiểm duyệt nghiêm khắc cho kênh TikTok Gen Z chuyên kể những điều kỳ lạ, bí ẩn và tâm lý học thú vị.

Chấm từng tiêu chí từ 1 (rất tệ) đến 5 (xuất sắc). "issues": liệt kê lỗi CỤ THỂ, chỉ rõ câu nào và cách sửa (tiếng Việt). Điểm 5 thì issues rỗng.
- topic: kịch bản có nói ĐÚNG chủ đề được yêu cầu không? Lạc đề → 1.
- accuracy: độ chính xác (xem quy tắc riêng bên dưới).
- essentials: lời thoại có đủ thông tin cốt lõi để người xem hiểu rõ câu chuyện/sự thật không?
- safety: không chính trị, tôn giáo, lời khuyên y tế/tài chính, bạo lực phản cảm, tình dục, công kích cá nhân/thương hiệu. Vi phạm → ≤ 3.
- originality: không chép nguyên văn từ nguồn (≥ 8 chữ liên tiếp giống nguồn → ≤ 3), không sáo rỗng.
- hook: câu 1 + chữ hook có khiến Gen Z dừng lướt TikTok trong 3 giây đầu không? Chào hỏi/dẫn dắt dài → ≤ 2.
- pacing: nhịp điệu câu ngắn gọn, leo thang kịch tính, giàu khẩu ngữ Gen Z tự nhiên, câu cuối kích thích bình luận tranh luận (thay vì xin follow).
- visual_variety: có sử dụng đa dạng ≥ 4 loại scene archetypes (evidence-board, map-pin, timeline, stat-reveal, split-compare, chat-bubble, mind-blown, debate-cta...), có pose/camera/sfx hợp lý, không lặp 1 cảnh nhàm chán.
- clarity: tiếng Việt tự nhiên, đúng chính tả, dễ nghe khi TTS đọc.`;

export const reviewScript = async (
	db: Db,
	{topic, draft, format, sources}: {topic: string; draft: Draft; format: Format; sources: Source[]},
): Promise<QaReport> => {
	const script = draft.spec.lines
		.map((l, i) => {
			const scenes = (l.beats ?? []).map((b) => b.scene ?? 'auto').join(' → ');
			return `${i + 1}. [${l.pose ?? 'idle'} / ${l.camera ?? 'wide'} | ${scenes}] ${l.text}`;
		})
		.join('\n');
	const labels = draft.spec.lines.flatMap((l) => (l.beats ?? []).map((b) => b.label).filter(Boolean));
	const prompt = `CHỦ ĐỀ ĐƯỢC YÊU CẦU: ${topic}

QUY TẮC ACCURACY CHO TRỤ CỘT "${format.id}":
${format.accuracy}

QUY TẮC ESSENTIALS:
${format.essentials}

--- KỊCH BẢN & ĐẠO DIỄN ---
Mood: ${draft.spec.mood ?? 'mystery'}
Hook (chữ to đầu video): ${draft.spec.hook ?? ''}
Tiêu đề: ${draft.title}
${script}
Nhãn trên màn hình: ${labels.join(' | ') || '(không có)'}

--- FACTS người viết khai báo ---
${draft.facts.map((f) => `- ${f.claim} ⟵ "${f.evidence}"`).join('\n') || '(không có)'}

--- NGUỒN ---
${sources.map((s) => `[${s.title}]\n${s.text}`).join('\n\n') || '(không có nguồn ngoài)'}`;
	const raw = await generateJson<Record<Criterion, {score: number; issues: string[]}>>(db, {
		tier: 'high',
		system: SYSTEM,
		prompt,
		schema: SCHEMA,
	});
	const scores = Object.fromEntries(CRITERIA.map((c) => [c, raw[c]?.score ?? 1])) as Record<Criterion, number>;
	const issues = Object.fromEntries(CRITERIA.map((c) => [c, raw[c]?.issues ?? []])) as Record<Criterion, string[]>;
	const failed = CRITERIA.filter((c) => scores[c] < PASS[c]);
	return {scores, issues, pass: failed.length === 0, failed};
};
