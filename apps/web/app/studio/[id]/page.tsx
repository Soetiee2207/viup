import {eq} from 'drizzle-orm';
import {notFound} from 'next/navigation';
import {readStudioSettings, schema} from '@viup/core';
import type {VideoSpec} from '@viup/video/types';
import {listStylePacks} from '@viup/video/styles';
import {StudioEditor} from '@/components/StudioEditor';
import {getDb} from '@/lib/db';
import {EDGE_VOICES, VIENEU_VOICES, listMusicTracks, listVoiceSamples} from '@/lib/studio';

export const dynamic = 'force-dynamic';

export default async function StudioDetailPage({params}: {params: Promise<{id: string}>}) {
	const {id} = await params;
	const scriptId = Number(id);
	if (!Number.isInteger(scriptId) || scriptId <= 0) notFound();

	const db = await getDb();
	const [row] = await db
		.select({
			id: schema.scripts.id,
			spec: schema.scripts.spec,
			format: schema.ideas.format,
		})
		.from(schema.scripts)
		.innerJoin(schema.ideas, eq(schema.scripts.ideaId, schema.ideas.id))
		.where(eq(schema.scripts.id, scriptId))
		.limit(1);
	if (!row) notFound();

	const spec = (typeof row.spec === 'string' ? JSON.parse(row.spec) : row.spec) as VideoSpec;
	const studio = readStudioSettings();
	const stylePacks = listStylePacks().map((s) => ({
		id: s.id,
		name: s.name,
		mood: s.mood,
		captionPreset: s.captionPreset,
		beatSync: s.beatSync,
	}));

	return (
		<StudioEditor
			scriptId={scriptId}
			format={row.format}
			initialSpec={spec}
			defaultTts={studio.tts}
			vieneuVoices={VIENEU_VOICES}
			edgeVoices={EDGE_VOICES}
			voiceSamples={listVoiceSamples()}
			musicTracks={listMusicTracks()}
			stylePacks={stylePacks}
		/>
	);
}
