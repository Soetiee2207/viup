import {eq} from 'drizzle-orm';
import {NextResponse} from 'next/server';
import {schema} from '@viup/core';
import type {VideoSpec} from '@viup/video/types';
import {getDb} from '@/lib/db';

export const runtime = 'nodejs';

export async function POST(req: Request, {params}: {params: Promise<{id: string}>}) {
	try {
		const {id} = await params;
		const scriptId = Number(id);
		const {spec} = (await req.json()) as {spec: VideoSpec};
		const db = await getDb();
		await db.update(schema.scripts).set({spec}).where(eq(schema.scripts.id, scriptId));
		return NextResponse.json({ok: true});
	} catch (e) {
		return NextResponse.json({ok: false, error: (e as Error).message}, {status: 500});
	}
}
