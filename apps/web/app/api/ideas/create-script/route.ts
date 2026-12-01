import {eq} from 'drizzle-orm';
import {NextResponse} from 'next/server';
import {makeScript, scrapeUrl, sourceFromText, type Source} from '@viup/brain';
import {schema} from '@viup/core';
import {getDb} from '@/lib/db';
import {createTask, failTask, finishTask, updateTask} from '@/lib/tasks';

export const runtime = 'nodejs';

export async function POST(req: Request) {
	let taskId: string | null = null;
	try {
		const body = (await req.json()) as {
			ideaId?: number;
			topic?: string;
			format?: string;
			sourceUrl?: string;
			sourceText?: string;
			angleHint?: string;
		};
		const db = await getDb();
		let topic = body.topic?.trim() ?? '';
		let format = body.format?.trim() || 'weird-mystery';
		let sources: Source[] | undefined;

		if (body.ideaId) {
			const [idea] = await db.select().from(schema.ideas).where(eq(schema.ideas.id, body.ideaId)).limit(1);
			if (!idea) return NextResponse.json({ok: false, error: 'Không tìm thấy ý tưởng'}, {status: 404});
			topic = idea.title;
			format = idea.format;
			if (idea.sourceText) {
				sources = [{title: idea.title, url: idea.sourceUrl ?? 'idea', text: idea.sourceText}];
			} else if (idea.sourceUrl && /^https?:\/\//i.test(idea.sourceUrl)) {
				try {
					const scraped = await scrapeUrl(idea.sourceUrl);
					sources = [{title: scraped.title, url: scraped.url, text: scraped.text}];
				} catch {}
			}
		} else if (body.sourceText) {
			sources = sourceFromText(body.sourceText, body.sourceUrl || topic);
		} else if (body.sourceUrl && /^https?:\/\//i.test(body.sourceUrl)) {
			const scraped = await scrapeUrl(body.sourceUrl);
			sources = [{title: scraped.title, url: scraped.url, text: scraped.text}];
			if (!topic) topic = scraped.title;
		}

		if (!topic) return NextResponse.json({ok: false, error: 'Thiếu chủ đề'}, {status: 400});
		if (body.angleHint) {
			sources = [...(sources ?? []), ...sourceFromText(`Góc khai thác được chọn: ${body.angleHint}`, 'selected-angle')];
		}

		const task = createTask({
			type: 'script',
			title: `Lên kịch bản: ${topic.slice(0, 48)}`,
			stage: 'Đang viết VideoSpec v2 & chấm QA bằng agy CLI...',
			progress: 35,
		});
		taskId = task.id;
		updateTask(task.id, {progress: 55});

		const result = await makeScript(db, {topic, format, sources});
		finishTask(task.id, {
			stage: result.pass ? 'Hoàn tất kịch bản (QA đạt)' : 'Hoàn tất kịch bản (cần chỉnh sửa)',
			scriptId: result.scriptId,
			href: `/studio/${result.scriptId}`,
		});
		return NextResponse.json({ok: true, scriptId: result.scriptId, pass: result.pass});
	} catch (e) {
		if (taskId) failTask(taskId, e, 'Lỗi viết kịch bản');
		return NextResponse.json({ok: false, error: (e as Error).message}, {status: 500});
	}
}
