import {desc, eq} from 'drizzle-orm';
import {schema} from '@viup/core';
import {RadarClient} from '@/components/RadarClient';
import {getDb} from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function IdeasPage() {
	const db = await getDb();
	const rows = await db
		.select({
			id: schema.ideas.id,
			format: schema.ideas.format,
			title: schema.ideas.title,
			summary: schema.ideas.summary,
			sourceUrl: schema.ideas.sourceUrl,
			score: schema.ideas.score,
		})
		.from(schema.ideas)
		.where(eq(schema.ideas.status, 'new'))
		.orderBy(desc(schema.ideas.score), desc(schema.ideas.id))
		.limit(80);

	return <RadarClient initialIdeas={rows} />;
}
