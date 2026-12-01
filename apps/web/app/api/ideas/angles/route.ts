import {NextResponse} from 'next/server';
import {proposeAnglesFromInput} from '@viup/brain';
import {getDb} from '@/lib/db';
import {createTask, failTask, finishTask, updateTask} from '@/lib/tasks';

export const runtime = 'nodejs';

export async function POST(req: Request) {
	let taskId: string | null = null;
	try {
		const {input, pillar} = (await req.json()) as {input?: string; pillar?: string};
		if (!input?.trim()) return NextResponse.json({ok: false, error: 'Thiếu từ khóa hoặc URL'}, {status: 400});
		const cleanInput = input.trim();
		const task = createTask({
			type: 'angles',
			title: `Tách 3 góc: ${cleanInput.slice(0, 45)}`,
			stage: 'Đang đọc nguồn & phân tích với agy CLI...',
			progress: 30,
		});
		taskId = task.id;
		const db = await getDb();
		updateTask(task.id, {progress: 60});
		const res = await proposeAnglesFromInput(db, cleanInput, pillar || undefined);
		finishTask(task.id, {stage: 'Đã đề xuất 3 góc kịch bản', href: '/ideas'});
		return NextResponse.json({ok: true, ...res});
	} catch (e) {
		if (taskId) failTask(taskId, e, 'Lỗi phân tích góc');
		return NextResponse.json({ok: false, error: (e as Error).message}, {status: 500});
	}
}
