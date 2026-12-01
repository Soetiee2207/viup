import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {NextResponse} from 'next/server';
import {readStudioSettings} from '@viup/core';
import {runTtsPreview, ttsPreviewDir} from '@/lib/studio';

export const runtime = 'nodejs';

export async function GET() {
	const wav = join(ttsPreviewDir, 'voice.wav');
	if (!existsSync(wav)) return new Response('Chưa có file preview', {status: 404});
	const buf = readFileSync(wav);
	return new Response(buf, {
		headers: {'Content-Type': 'audio/wav', 'Cache-Control': 'no-store'},
	});
}

export async function POST(req: Request) {
	try {
		const body = (await req.json()) as {
			text?: string;
			engine?: string;
			voice?: string;
			refAudio?: string;
			device?: string;
		};
		const studio = readStudioSettings();
		const text = body.text?.trim() || 'Nếu bạn nhớ đuôi Pikachu có vệt đen, thì rất tiếc, ký ức vừa đánh lừa bạn rồi!';
		await runTtsPreview({
			text,
			engine: body.engine || studio.tts.engine,
			voice: body.voice || studio.tts.voice,
			refAudio: body.refAudio ?? studio.tts.refAudio,
			device: body.device || studio.tts.device,
		});
		return NextResponse.json({ok: true, url: `/api/tts/preview?t=${Date.now()}`});
	} catch (e) {
		return NextResponse.json({ok: false, error: (e as Error).message}, {status: 500});
	}
}
