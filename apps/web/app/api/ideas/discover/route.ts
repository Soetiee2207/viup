import {NextResponse} from 'next/server';
import {crawlTrends, discoverIdeas, FORMATS} from '@viup/brain';
import {getDb} from '@/lib/db';
import {appendTaskLog, createTask, failTask, finishTask, updateTask} from '@/lib/tasks';

export const runtime = 'nodejs';

export async function POST(req: Request) {
	const body = (await req.json().catch(() => ({}))) as {pillar?: string};
	const pillarLabel = body.pillar && FORMATS[body.pillar] ? body.pillar : 'tất cả pillar';
	const task = createTask({
		type: 'discover',
		title: `Quét Trend Mới (${pillarLabel})`,
		stage: 'Đang crawl Reddit / Google Trends / Wiki...',
		progress: 20,
	});
	try {
		const db = await getDb();
		const targetFormats = body.pillar && FORMATS[body.pillar] ? [body.pillar] : Object.keys(FORMATS);
		const {items, errors} = await crawlTrends({pillar: body.pillar || undefined, perSource: 6});
		appendTaskLog(task.id, `Thu thập được ${items.length} chủ đề thô từ nguồn`);
		updateTask(task.id, {stage: 'Đang dùng agy CLI lọc & chấm điểm ý tưởng...', progress: 55});
		let added = 0;
		for (const f of targetFormats) {
			added += await discoverIdeas(db, {format: f, count: 6, rawTrends: items});
		}
		finishTask(task.id, {stage: `Thêm ${added} ý tưởng mới (${items.length} nguồn)`, href: '/ideas'});
		return NextResponse.json({ok: true, added, crawledCount: items.length, errors});
	} catch (e) {
		failTask(task.id, e, 'Lỗi quét trend');
		return NextResponse.json({ok: false, error: (e as Error).message}, {status: 500});
	}
}
