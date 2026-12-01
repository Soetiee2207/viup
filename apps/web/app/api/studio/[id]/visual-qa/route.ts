import {existsSync, readdirSync} from 'node:fs';
import {eq} from 'drizzle-orm';
import {NextResponse} from 'next/server';
import {runVisualQa} from '@viup/brain';
import {schema} from '@viup/core';
import type {VideoSpec} from '@viup/video/types';
import {getDb} from '@/lib/db';
import {stillsDir} from '@/lib/studio';
import {appendTaskLog, createTask, failTask, finishTask, updateTask} from '@/lib/tasks';

export const runtime = 'nodejs';

export async function POST(req: Request, {params}: {params: Promise<{id: string}>}) {
	const {id} = await params;
	const scriptId = Number(id);
	const body = (await req.json().catch(() => ({}))) as {
		spec?: VideoSpec;
		tts?: {engine?: string; voice?: string; refAudio?: string; device?: string};
	};
	const db = await getDb();
	const [script] = await db.select().from(schema.scripts).where(eq(schema.scripts.id, scriptId)).limit(1);
	if (!script) return NextResponse.json({ok: false, error: 'Không tìm thấy kịch bản'}, {status: 404});

	const spec = body.spec ?? (script.spec as VideoSpec);
	const task = createTask({
		type: 'visual-qa',
		title: `Visual QA · #${scriptId} ${spec.title || ''}`.trim(),
		stage: 'Đang kiểm tra bố cục & render stills Safe-Zone...',
		progress: 20,
		scriptId,
	});

	try {
		const result = await runVisualQa(db, spec, {
			specFilePrefix: `${scriptId}-studio`,
			tts: body.tts,
			onLog: (line) => {
				appendTaskLog(task.id, line);
				if (line.includes('vòng 1')) updateTask(task.id, {stage: line, progress: 42});
				if (line.includes('vòng 2')) updateTask(task.id, {stage: line, progress: 75});
			},
		});

		await db.update(schema.scripts).set({spec: result.spec}).where(eq(schema.scripts.id, scriptId));
		const stamp = Date.now();
		const files = existsSync(stillsDir)
			? readdirSync(stillsDir)
					.filter((f) => /^s\d+\.png$/i.test(f))
					.sort()
			: [];
		finishTask(task.id, {stage: result.summary, href: `/studio/${scriptId}`});

		return NextResponse.json({
			ok: true,
			pass: result.pass,
			summary: result.summary,
			spec: result.spec,
			rounds: result.rounds,
			frames: files.map((f) => `/api/stills/${f}?t=${stamp}`),
			sheet: existsSync(`${stillsDir}/sheet.png`) ? `/api/stills/sheet.png?t=${stamp}` : null,
			taskId: task.id,
		});
	} catch (e) {
		failTask(task.id, e, 'Lỗi Visual QA');
		return NextResponse.json({ok: false, error: (e as Error).message, taskId: task.id}, {status: 500});
	}
}
