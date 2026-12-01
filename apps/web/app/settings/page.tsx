import {existsSync, readFileSync} from 'node:fs';
import {ALLOWED_MODELS, fetchAvailableModels} from '@viup/brain';
import {ensureDefaultChannel, readPublishSettings, readStudioSettings, schema, secretsPath} from '@viup/core';
import {SettingsClient} from '@/components/SettingsClient';
import {allAuthStatus} from '@/lib/auth';
import {getDb} from '@/lib/db';
import {EDGE_VOICES, VIENEU_VOICES, listVoiceSamples} from '@/lib/studio';

export const dynamic = 'force-dynamic';

const readTikTokClientInfo = () => {
	const file = secretsPath('tiktok_client.json');
	if (!existsSync(file)) return {hasClientConfig: false, clientKeyMasked: ''};
	try {
		const c = JSON.parse(readFileSync(file, 'utf8')) as {client_key?: string; client_secret?: string};
		const key = c.client_key?.trim() ?? '';
		const secret = c.client_secret?.trim() ?? '';
		const valid = Boolean(key && secret && !key.startsWith('DAN_') && !secret.startsWith('DAN_'));
		const masked = key.length > 6 ? `${key.slice(0, 4)}••••${key.slice(-3)}` : key;
		return {hasClientConfig: valid, clientKeyMasked: valid ? masked : ''};
	} catch {
		return {hasClientConfig: false, clientKeyMasked: ''};
	}
};

const readYoutubeClientInfo = () => {
	const file = secretsPath('youtube_client.json');
	if (!existsSync(file)) return {hasClientConfig: false, clientIdMasked: ''};
	try {
		const raw = JSON.parse(readFileSync(file, 'utf8')) as {
			installed?: {client_id?: string; client_secret?: string};
			web?: {client_id?: string; client_secret?: string};
			client_id?: string;
			client_secret?: string;
		};
		const c = raw.installed ?? raw.web ?? raw;
		const id = c.client_id?.trim() ?? '';
		const secret = c.client_secret?.trim() ?? '';
		const valid = Boolean(id && secret);
		const masked = id.length > 10 ? `${id.slice(0, 6)}••••${id.slice(-8)}` : id;
		return {hasClientConfig: valid, clientIdMasked: valid ? masked : ''};
	} catch {
		return {hasClientConfig: false, clientIdMasked: ''};
	}
};

export default async function SettingsPage() {
	const db = await getDb();
	await ensureDefaultChannel(db);
	const [channel] = await db.select().from(schema.channels).limit(1);
	const studio = readStudioSettings();
	const pub = readPublishSettings();
	const liveModels = await fetchAvailableModels();
	const baseModels = liveModels.length > 0 ? [...liveModels] : ALLOWED_MODELS.map((id) => ({id, label: id}));

	// Giữ lại các model đã lưu trong data/studio.json nếu danh sách agy models hiện tại chưa có
	const seen = new Set(baseModels.map((m) => m.id));
	for (const savedId of [studio.agy.high, studio.agy.medium, studio.agy.low]) {
		if (savedId && !seen.has(savedId)) {
			seen.add(savedId);
			baseModels.unshift({id: savedId, label: `${savedId} (đang lưu)`});
		}
	}

	const auth = await allAuthStatus();

	return (
		<SettingsClient
			initialStudio={studio}
			initialChannel={{
				name: channel.name,
				videosPerDay: channel.videosPerDay,
				formats: channel.formats,
			}}
			initialPublish={pub}
			models={baseModels}
			vieneuVoices={VIENEU_VOICES}
			edgeVoices={EDGE_VOICES}
			initialSamples={listVoiceSamples()}
			tiktokStatus={auth.tiktok}
			initialTiktokClient={readTikTokClientInfo()}
			youtubeStatus={auth.youtube}
			initialYoutubeClient={readYoutubeClientInfo()}
		/>
	);
}
