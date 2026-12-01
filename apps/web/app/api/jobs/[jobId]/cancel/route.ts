import {NextResponse} from 'next/server';
import {cancelTask} from '@/lib/tasks';

export const runtime = 'nodejs';

export async function POST(_req: Request, {params}: {params: Promise<{jobId: string}>}) {
	const {jobId} = await params;
	const cancelled = cancelTask(jobId);
	if (!cancelled) {
		return NextResponse.json({ok: false, error: 'Tiến trình không còn chạy hoặc không tồn tại'}, {status: 400});
	}
	return NextResponse.json({ok: true});
}
