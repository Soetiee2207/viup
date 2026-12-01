import {NextResponse} from 'next/server';
import {getTask} from '@/lib/tasks';

export const runtime = 'nodejs';

export async function GET(_req: Request, {params}: {params: Promise<{jobId: string}>}) {
	const {jobId} = await params;
	const job = getTask(jobId);
	if (!job) return NextResponse.json({ok: false, error: 'Không tìm thấy job'}, {status: 404});
	return NextResponse.json({ok: true, job});
}
