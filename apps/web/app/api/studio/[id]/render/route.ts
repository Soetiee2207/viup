import {eq} from 'drizzle-orm';
import {NextResponse} from 'next/server';
import {schema} from '@viup/core';
import type {VideoSpec} from '@viup/video/types';
import {getDb} from '@/lib/db';
import {startRenderJob} from '@/lib/studio';

export const runtime = 'nodejs';

export async function POST(req: Request, {params}: {params: Promise<{id: string}>}) {
	try {
		const {id} = await params;
		const scriptId = Number(id);
		const body = (await req.json()) as {
			spec: VideoSpec;
			tts?: {engine?: string; voice?: string; refAudio?: string; device?: string};
		};
		const db = await getDb();
		const [script] = await db.select().from(schema.scripts).where(eq(schema.scripts.id, scriptId)).limit(1);
		if (!script) return NextResponse.json({ok: false, error: 'Không tìm thấy kịch bản'}, {status: 404});
		const [idea] = await db.select().from(schema.ideas).where(eq(schema.ideas.id, script.ideaId)).limit(1);
		await db.update(schema.scripts).set({spec: body.spec}).where(eq(schema.scripts.id, scriptId));

		const job = startRenderJob(db, {
			scriptId,
			topic: idea?.title ?? body.spec.title ?? 'TikTok Video',
			format: idea?.format ?? 'weird-mystery',
			spec: body.spec,
			ttsOverride: body.tts,
		});
		return NextResponse.json({ok: true, jobId: job.id});
	} catch (e) {
		return NextResponse.json({ok: false, error: (e as Error).message}, {status: 500});
	}
}
