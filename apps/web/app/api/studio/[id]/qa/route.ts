import {eq} from 'drizzle-orm';
import {NextResponse} from 'next/server';
import {getFormat, reviewScript, validateSpec} from '@viup/brain';
import {schema} from '@viup/core';
import type {VideoSpec} from '@viup/video/types';
import {getDb} from '@/lib/db';

export const runtime = 'nodejs';

export async function POST(req: Request, {params}: {params: Promise<{id: string}>}) {
	try {
		const {id} = await params;
		const scriptId = Number(id);
		const body = (await req.json().catch(() => ({}))) as {spec?: VideoSpec};
		const db = await getDb();
		const [script] = await db.select().from(schema.scripts).where(eq(schema.scripts.id, scriptId)).limit(1);
		if (!script) return NextResponse.json({ok: false, error: 'Không tìm thấy kịch bản'}, {status: 404});
		const [idea] = await db.select().from(schema.ideas).where(eq(schema.ideas.id, script.ideaId)).limit(1);

		const spec = body.spec ?? (script.spec as VideoSpec);
		const check = validateSpec(spec);
		const format = getFormat(idea?.format ?? 'weird-mystery');
		const sources = idea?.sourceText ? [{title: idea.title, url: idea.sourceUrl ?? 'source', text: idea.sourceText}] : [];
		const qa = await reviewScript(db, {
			topic: idea?.title ?? spec.title ?? 'Chủ đề TikTok',
			draft: {
				title: spec.title ?? idea?.title ?? '',
				spec,
				facts: [],
				covered: true,
				subject: {name: idea?.title ?? ''},
			},
			format,
			sources,
		});
		const pass = check.errors.length === 0 && qa.pass;
		await db
			.update(schema.scripts)
			.set({
				spec,
				status: pass ? 'passed' : 'failed',
				qaReport: [{title: spec.title, errors: check.errors, warnings: check.warnings, qa}],
			})
			.where(eq(schema.scripts.id, scriptId));
		return NextResponse.json({ok: true, pass, check, qa});
	} catch (e) {
		return NextResponse.json({ok: false, error: (e as Error).message}, {status: 500});
	}
}
