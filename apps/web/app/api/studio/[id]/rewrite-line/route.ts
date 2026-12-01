import {NextResponse} from 'next/server';
import {generateJson} from '@viup/brain';
import type {SpecLine, VideoSpec} from '@viup/video/types';
import {getDb} from '@/lib/db';

export const runtime = 'nodejs';

const LINE_SCHEMA = {
	type: 'object',
	properties: {
		text: {type: 'string'},
		emotion: {type: 'string', enum: ['vui', 'buon', 'ngacnhien', 'binhthuong', 'nghingo', 'hoanghot']},
		delivery: {type: 'string'},
		pose: {type: 'string', enum: ['idle', 'point', 'think', 'shock', 'shrug', 'whisper', 'mindblown', 'hold-prop']},
		camera: {type: 'string', enum: ['wide', 'closeup', 'pan-left', 'pan-right', 'zoom-punch', 'shake']},
	},
	required: ['text', 'emotion', 'pose', 'camera'],
};

export async function POST(req: Request) {
	try {
		const {spec, lineIndex, instruction} = (await req.json()) as {
			spec: VideoSpec;
			lineIndex: number;
			instruction?: string;
		};
		const target = spec.lines[lineIndex];
		if (!target) return NextResponse.json({ok: false, error: 'Câu không tồn tại'}, {status: 404});
		const db = await getDb();
		const context = spec.lines.map((l, i) => `${i + 1}. ${i === lineIndex ? '>>> ' : ''}${l.text}`).join('\n');
		const out = await generateJson<Partial<SpecLine>>(db, {
			tier: 'high',
			system: 'Bạn là biên kịch TikTok Gen Z. Viết lại ĐÚNG 1 câu thoại cho cuốn hút, tự nhiên, ngắn gọn (≤ 22 chữ) nhưng giữ nguyên mạch truyện.',
			prompt: `Tiêu đề: ${spec.title ?? ''}\nNgữ cảnh toàn kịch bản:\n${context}\n\nCâu cần viết lại (#${lineIndex + 1}): "${target.text}"\nYêu cầu thêm: ${instruction?.trim() || 'Làm gãy gọn, gây tò mò và tự nhiên hơn khi nghe TTS.'}`,
			schema: LINE_SCHEMA,
		});
		return NextResponse.json({
			ok: true,
			line: {
				...target,
				text: out.text ?? target.text,
				emotion: out.emotion ?? target.emotion,
				delivery: out.delivery ?? target.delivery,
				pose: out.pose ?? target.pose,
				camera: out.camera ?? target.camera,
			},
		});
	} catch (e) {
		return NextResponse.json({ok: false, error: (e as Error).message}, {status: 500});
	}
}
