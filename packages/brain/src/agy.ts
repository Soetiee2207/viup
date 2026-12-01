// Adapter gọi `agy` CLI (thay thế hoàn toàn Gemini REST API).
// Trần model mặc định: gemini-4-hydrogen-medium (tùy biến qua AGY_MODEL_HIGH / MEDIUM / LOW).
import {spawn} from 'node:child_process';
import {unlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {and, eq, gte, inArray, sql} from 'drizzle-orm';
import {readStudioSettings, schema, type Db} from '@viup/core';

const SERVICE = 'agy';
const PROMPT_ARG_LIMIT = 6000;

export type ModelTier = 'high' | 'medium' | 'low';

export const ALLOWED_MODELS = [
	'gemini-4-hydrogen-medium',
	'gemini-4-hydrogen-low',
	'gemini-4-hydrogen-high',
	'gemini-4-neon-low',
	'gemini-4-neon-medium',
	'gemini-4-neon-high',
	'gemini-4-carbon-low',
	'gemini-4-carbon-medium',
] as const;

const DEFAULT_BY_TIER: Record<ModelTier, string> = {
	high: 'gemini-4-hydrogen-medium',
	medium: 'gemini-4-hydrogen-medium',
	low: 'gemini-4-hydrogen-low',
};

const ENV_BY_TIER: Record<ModelTier, string> = {
	high: 'AGY_MODEL_HIGH',
	medium: 'AGY_MODEL_MEDIUM',
	low: 'AGY_MODEL_LOW',
};

export const modelFor = (tier: ModelTier = 'high'): string => {
	const envVal = process.env[ENV_BY_TIER[tier]]?.trim();
	if (envVal) return envVal;
	try {
		const studio = readStudioSettings();
		if (studio.agy[tier]) return studio.agy[tier];
	} catch {}
	return DEFAULT_BY_TIER[tier];
};

let cachedModels: {id: string; label: string}[] = [];
let cachedModelsAt = 0;
const MODELS_CACHE_MS = 5 * 60_000;

export const fetchAvailableModels = (forceRefresh = false): Promise<{id: string; label: string}[]> => {
	if (!forceRefresh && cachedModels.length > 0 && Date.now() - cachedModelsAt < MODELS_CACHE_MS) {
		return Promise.resolve(cachedModels);
	}
	return new Promise((resolve) => {
		const child = spawn('agy', ['models'], {shell: false, stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true});
		let out = '';
		let settled = false;
		const finish = (list: {id: string; label: string}[]) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			if (list.length > 0) {
				cachedModels = list;
				cachedModelsAt = Date.now();
			}
			resolve(list.length > 0 ? list : cachedModels);
		};
		const timer = setTimeout(() => {
			child.kill();
			finish([]);
		}, 4000);
		child.stdout.on('data', (c: Buffer) => {
			out += c.toString('utf8');
		});
		child.on('error', () => finish([]));
		child.on('close', () => {
			const list = out
				.split(/\r?\n/)
				.map((l) => l.trim().split(/\t+/))
				.filter((p) => p.length >= 2 && p[0] && !p[0].startsWith('Fetching'))
				.map(([id, label]) => ({id, label}));
			finish(list);
		});
	});
};

export const models = () => [modelFor('high'), modelFor('medium'), modelFor('low')];

const localDayStart = () => {
	const d = new Date();
	d.setHours(0, 0, 0, 0);
	return d;
};

export type UsageReport = {model: string; day: number; errors: number}[];

export const usage = async (db: Db): Promise<UsageReport> => {
	const since = localDayStart();
	return Promise.all(
		[...new Set(models())].map(async (model) => {
			const [ok] = await db
				.select({n: sql<number>`count(*)`})
				.from(schema.apiCalls)
				.where(
					and(
						eq(schema.apiCalls.service, SERVICE),
						eq(schema.apiCalls.model, model),
						inArray(schema.apiCalls.status, ['pending', 'ok']),
						gte(schema.apiCalls.createdAt, since),
					),
				);
			const [err] = await db
				.select({n: sql<number>`count(*)`})
				.from(schema.apiCalls)
				.where(
					and(
						eq(schema.apiCalls.service, SERVICE),
						eq(schema.apiCalls.model, model),
						eq(schema.apiCalls.status, 'error'),
						gte(schema.apiCalls.createdAt, since),
					),
				);
			return {model, day: Number(ok.n), errors: Number(err.n)};
		}),
	);
};

export type Request = {
	system: string;
	prompt: string;
	schema: object;
	tier?: ModelTier;
	model?: string;
	timeoutSec?: number;
	retries?: number;
};

type AgyCliResult = {
	status?: string;
	response?: string;
	error?: string;
	structured_output?: unknown;
	usage?: {total_tokens?: number};
};

const extractJson = (raw: string): unknown => {
	const trimmed = raw.trim();
	const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
	const candidate = fenced ? fenced[1].trim() : trimmed;
	try {
		return JSON.parse(candidate);
	} catch {
		const start = candidate.indexOf('{');
		const end = candidate.lastIndexOf('}');
		if (start >= 0 && end > start) return JSON.parse(candidate.slice(start, end + 1));
		throw new Error(`Không parse được JSON từ agy: ${trimmed.slice(0, 200)}`);
	}
};

const runAgyProcess = (args: string[], timeoutMs: number): Promise<{stdout: string; stderr: string; code: number}> =>
	new Promise((resolve, reject) => {
		const child = spawn('agy', args, {
			shell: false,
			stdio: ['ignore', 'pipe', 'pipe'],
			windowsHide: true,
		});
		let stdout = '';
		let stderr = '';
		let settled = false;
		const timer = setTimeout(() => {
			if (settled) return;
			settled = true;
			child.kill();
			reject(new Error(`agy CLI quá thời gian (${Math.round(timeoutMs / 1000)}s)`));
		}, timeoutMs);

		child.stdout.on('data', (chunk: Buffer) => {
			stdout += chunk.toString('utf8');
		});
		child.stderr.on('data', (chunk: Buffer) => {
			stderr += chunk.toString('utf8');
		});
		child.on('error', (err) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			reject(new Error(`Không gọi được agy CLI: ${err.message}`));
		});
		child.on('close', (code) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			resolve({stdout, stderr, code: code ?? 1});
		});
	});

const invokeOnce = async <T>(model: string, fullPrompt: string, schemaObj: object, timeoutSec: number): Promise<{data: T; tokens: number | null}> => {
	const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
	const schemaFile = join(tmpdir(), `viup-schema-${id}.json`);
	let promptFile: string | null = null;
	try {
		writeFileSync(schemaFile, JSON.stringify(schemaObj), 'utf8');
		let printArg: string;
		// Windows giới hạn độ dài command line (~32KB) -> prompt dài ghi ra file tạm để agy đọc
		if (fullPrompt.length > PROMPT_ARG_LIMIT) {
			promptFile = join(tmpdir(), `viup-prompt-${id}.txt`);
			writeFileSync(promptFile, fullPrompt, 'utf8');
			printArg = `Đọc toàn bộ yêu cầu và dữ liệu trong file "${promptFile}" bằng công cụ đọc file. Tuyệt đối không tạo hoặc sửa bất kỳ file nào. Trả về đúng JSON theo schema.`;
		} else {
			printArg = fullPrompt;
		}
		const args = [
			`--print=${printArg}`,
			`--model=${model}`,
			'--output-format=json',
			`--json-schema=${schemaFile}`,
			'--disable-slash-commands',
			`--print-timeout=${timeoutSec}s`,
		];
		const {stdout, stderr, code} = await runAgyProcess(args, timeoutSec * 1000 + 15_000);
		if (code !== 0 && !stdout.trim()) {
			throw new Error(`agy CLI lỗi (mã ${code}): ${(stderr || 'không rõ nguyên nhân').slice(0, 300)}`);
		}
		const envelope = JSON.parse(stdout.trim()) as AgyCliResult;
		if (envelope.status && envelope.status !== 'SUCCESS') {
			throw new Error(`agy CLI trả trạng thái ${envelope.status}: ${(envelope.error ?? envelope.response ?? '').slice(0, 300)}`);
		}
		const data = (envelope.structured_output ?? extractJson(envelope.response ?? '')) as T;
		return {data, tokens: envelope.usage?.total_tokens ?? null};
	} finally {
		try {
			unlinkSync(schemaFile);
		} catch {}
		if (promptFile) {
			try {
				unlinkSync(promptFile);
			} catch {}
		}
	}
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const generateJson = async <T>(db: Db, req: Request): Promise<T> => {
	const model = req.model?.trim() || modelFor(req.tier ?? 'high');
	const timeoutSec = req.timeoutSec ?? 180;
	const maxRetries = req.retries ?? 2;
	const fullPrompt = `${req.system.trim()}\n\n---\n\n${req.prompt.trim()}\n\nChỉ trả về đúng JSON khớp schema được cung cấp, không chỉnh sửa file trong dự án.`;

	let lastError: unknown;
	for (let attempt = 0; attempt <= maxRetries; attempt++) {
		const [row] = await db.insert(schema.apiCalls).values({service: SERVICE, model}).returning({id: schema.apiCalls.id});
		const done = (values: Partial<typeof schema.apiCalls.$inferInsert>) =>
			db.update(schema.apiCalls).set(values).where(eq(schema.apiCalls.id, row.id));
		try {
			const {data, tokens} = await invokeOnce<T>(model, fullPrompt, req.schema, timeoutSec);
			await done({status: 'ok', tokens});
			return data;
		} catch (e) {
			lastError = e;
			await done({status: 'error', error: String(e).slice(0, 300)});
			if (attempt < maxRetries) {
				const wait = 2000 * (attempt + 1);
				console.log(`  [agy] ${model} lỗi lần ${attempt + 1}, thử lại sau ${wait / 1000}s`);
				await sleep(wait);
			}
		}
	}
	throw lastError instanceof Error ? lastError : new Error(String(lastError));
};
