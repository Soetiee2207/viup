// Script kiểm tra nhanh kết nối agy CLI với gemini-3.8-flash-medium và gemini-3.8-flash-high
import {createDb, loadEnv, migrateDb} from '@viup/core';
import {generateJson, modelFor} from './agy.ts';

loadEnv();
const db = createDb();
await migrateDb(db);

const SCHEMA = {
	type: 'object',
	properties: {
		hook: {type: 'string'},
		summary: {type: 'string'},
		score: {type: 'integer', minimum: 1, maximum: 5},
	},
	required: ['hook', 'summary', 'score'],
};

for (const tier of ['medium', 'high'] as const) {
	const model = modelFor(tier);
	console.log(`• Đang test ${model}...`);
	const out = await generateJson<{hook: string; summary: string; score: number}>(db, {
		tier,
		system: 'Bạn là biên kịch TikTok tiếng Việt cho Gen Z, chuyên các chủ đề bí ẩn & sự thật lạ.',
		prompt: 'Viết thử 1 câu hook (≤ 12 chữ) và tóm tắt ngắn (1 câu) về hiện tượng Deja Vu, chấm điểm độ tò mò (1-5).',
		schema: SCHEMA,
		timeoutSec: 60,
		retries: 1,
	});
	console.log(`  ✓ ${model}:`, JSON.stringify(out));
}
