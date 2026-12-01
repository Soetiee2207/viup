import {eq} from 'drizzle-orm';
import {NextResponse} from 'next/server';
import {schema} from '@viup/core';
import type {VideoSpec} from '@viup/video/types';
import {getDb} from '@/lib/db';
import {runStillsForScript} from '@/lib/studio';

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
		await db.update(schema.scripts).set({spec: body.spec}).where(eq(schema.scripts.id, scriptId));
		const result = await runStillsForScript(scriptId, body.spec, body.tts);
		const stamp = Date.now();
		return NextResponse.json({
			ok: true,
			frames: result.files.map((f) => `/api/stills/${f}?t=${stamp}`),
			sheet: result.sheet ? `/api/stills/${result.sheet}?t=${stamp}` : null,
		});
	} catch (e) {
		return NextResponse.json({ok: false, error: (e as Error).message}, {status: 500});
	}
}
