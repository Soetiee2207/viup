import {eq} from 'drizzle-orm';
import {NextResponse} from 'next/server';
import {directSpec} from '@viup/brain';
import {schema} from '@viup/core';
import type {VideoSpec} from '@viup/video/types';
import {getDb} from '@/lib/db';
import {createTask, failTask, finishTask, updateTask} from '@/lib/tasks';

export const runtime = 'nodejs';

export async function POST(req: Request, {params}: {params: Promise<{id: string}>}) {
	const {id} = await params;
	const scriptId = Number(id);
	const body = (await req.json().catch(() => ({}))) as {spec?: VideoSpec; stylePackId?: string};
	const db = await getDb();
	const [script] = await db.select().from(schema.scripts).where(eq(schema.scripts.id, scriptId)).limit(1);
	if (!script) return NextResponse.json({ok: false, error: 'Không tìm thấy kịch bản'}, {status: 404});
	const [idea] = await db.select().from(schema.ideas).where(eq(schema.ideas.id, script.ideaId)).limit(1);

	const spec = body.spec ?? (script.spec as VideoSpec);
	const task = createTask({
		type: 'direct',
		title: `Director AI (Pass 2) · #${scriptId} ${spec.title || ''}`.trim(),
		stage: 'Đang phân tích Style Pack & chọn Shot Recipes...',
		progress: 25,
		scriptId,
	});

	try {
		updateTask(task.id, {stage: 'Đang để agy đạo diễn camera, transition & cueWord...', progress: 50});
		const directed = await directSpec(db, {
			topic: idea?.title ?? spec.title ?? 'Chủ đề TikTok',
			formatId: idea?.format,
			spec,
			stylePackId: body.stylePackId ?? spec.stylePack,
		});
		await db.update(schema.scripts).set({spec: directed}).where(eq(schema.scripts.id, scriptId));
		finishTask(task.id, {stage: 'Đạo diễn Pass 2 hoàn tất!', href: `/studio/${scriptId}`});
		return NextResponse.json({ok: true, spec: directed, taskId: task.id});
	} catch (e) {
		failTask(task.id, e, 'Lỗi Director Pass 2');
		return NextResponse.json({ok: false, error: (e as Error).message, taskId: task.id}, {status: 500});
	}
}
