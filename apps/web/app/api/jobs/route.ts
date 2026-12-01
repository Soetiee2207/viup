import {NextResponse} from 'next/server';
import {listTasks} from '@/lib/tasks';

export const runtime = 'nodejs';

export async function GET() {
	const tasks = listTasks();
	const runningCount = tasks.filter((t) => t.status === 'running').length;
	return NextResponse.json({ok: true, tasks, runningCount});
}
