import {mkdirSync, writeFileSync} from 'node:fs';
import {basename, join} from 'node:path';
import {eq} from 'drizzle-orm';
import {NextResponse} from 'next/server';
import {ALLOWED_MODELS, fetchAvailableModels, generateJson} from '@viup/brain';
import {
	DEFAULT_FORMATS,
	ensureDefaultChannel,
	readPublishSettings,
	readStudioSettings,
	schema,
	voicesRoot,
	writePublishSettings,
	writeStudioSettings,
	type PublishSettings,
	type StudioSettings,
} from '@viup/core';
import {getDb} from '@/lib/db';

export const runtime = 'nodejs';

export async function POST(req: Request) {
	try {
		const contentType = req.headers.get('content-type') ?? '';
		if (contentType.includes('multipart/form-data')) {
			const form = await req.formData();
			const file = form.get('file');
			const transcript = String(form.get('transcript') ?? '').trim();
			if (!(file instanceof File)) return NextResponse.json({ok: false, error: 'Chưa chọn file audio'}, {status: 400});
			const cleanName = basename(file.name).replace(/[^a-zA-Z0-9._-]/g, '_');
			if (!/\.(wav|mp3|m4a|ogg)$/i.test(cleanName)) {
				return NextResponse.json({ok: false, error: 'Chỉ hỗ trợ .wav, .mp3, .m4a, .ogg'}, {status: 400});
			}
			const dir = voicesRoot();
			mkdirSync(dir, {recursive: true});
			const target = join(dir, cleanName);
			const buf = Buffer.from(await file.arrayBuffer());
			writeFileSync(target, buf);
			if (transcript) writeFileSync(target.replace(/\.[^.]+$/, '.txt'), transcript, 'utf8');
			return NextResponse.json({ok: true, name: cleanName, path: target});
		}

		const body = (await req.json()) as {
			action?: 'save' | 'test-agy' | 'refresh-models';
			model?: string;
			studio?: StudioSettings;
			channel?: {name: string; videosPerDay: number; formats: Record<string, number>};
			draftTiktok?: boolean;
			publish?: Partial<PublishSettings>;
		};
		const db = await getDb();

		if (body.action === 'refresh-models') {
			const live = await fetchAvailableModels(true);
			const models = live.length > 0 ? live : ALLOWED_MODELS.map((id) => ({id, label: id}));
			return NextResponse.json({ok: true, models});
		}

		if (body.action === 'test-agy') {
			const started = Date.now();
			const out = await generateJson<{ok: boolean; reply: string}>(db, {
				model: body.model,
				tier: 'medium',
				system: 'Trả lời JSON ngắn gọn.',
				prompt: 'Xác nhận kết nối agy CLI cho Viup TikTok Studio bằng một câu tiếng Việt vui vẻ.',
				schema: {
					type: 'object',
					properties: {ok: {type: 'boolean'}, reply: {type: 'string'}},
					required: ['ok', 'reply'],
				},
				timeoutSec: 60,
				retries: 0,
			});
			return NextResponse.json({ok: true, latencyMs: Date.now() - started, out});
		}

		if (body.studio) {
			writeStudioSettings(body.studio);
		}
		if (body.channel) {
			await ensureDefaultChannel(db);
			const [ch] = await db.select().from(schema.channels).limit(1);
			const sum = Object.values(body.channel.formats).reduce((a, b) => a + b, 0);
			const formats =
				sum > 0
					? Object.fromEntries(Object.entries(body.channel.formats).map(([k, v]) => [k, Math.round((v / sum) * 100) / 100]))
					: DEFAULT_FORMATS;
			await db
				.update(schema.channels)
				.set({
					name: body.channel.name.trim() || ch.name,
					videosPerDay: Math.min(10, Math.max(1, Number(body.channel.videosPerDay) || 3)),
					formats,
				})
				.where(eq(schema.channels.id, ch.id));
		}
		if (body.publish) {
			writePublishSettings(body.publish);
		} else if (typeof body.draftTiktok === 'boolean') {
			writePublishSettings({tiktok: body.draftTiktok});
		}
		return NextResponse.json({ok: true, studio: readStudioSettings(), publish: readPublishSettings()});
	} catch (e) {
		return NextResponse.json({ok: false, error: (e as Error).message}, {status: 500});
	}
}
