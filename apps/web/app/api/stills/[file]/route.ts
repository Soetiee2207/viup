import {existsSync, readFileSync} from 'node:fs';
import {join, resolve, sep} from 'node:path';
import {stillsDir} from '@/lib/studio';

export const runtime = 'nodejs';

export async function GET(_req: Request, {params}: {params: Promise<{file: string}>}) {
	const {file} = await params;
	const target = resolve(stillsDir, file);
	if (!target.startsWith(stillsDir + sep) || !file.endsWith('.png') || !existsSync(target)) {
		return new Response('Không tìm thấy ảnh', {status: 404});
	}
	const buf = readFileSync(target);
	return new Response(buf, {
		headers: {
			'Content-Type': 'image/png',
			'Cache-Control': 'no-store',
		},
	});
}
