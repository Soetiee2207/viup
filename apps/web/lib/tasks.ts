// Global Studio Background Task Manager (lưu trên globalThis + ghi nhật ký ra data/logs/YYYY-MM-DD.log).
import {appendFileSync, mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {findRepoRoot} from '@viup/core';

export type TaskType = 'render' | 'stills' | 'tts' | 'discover' | 'angles' | 'script' | 'drafts' | 'stats' | 'auth' | 'visual-qa' | 'direct';
export type TaskStatus = 'running' | 'done' | 'error' | 'cancelled';

export type StudioTask = {
	id: string;
	type: TaskType;
	title: string;
	status: TaskStatus;
	stage: string;
	progress: number;
	logs: string[];
	scriptId?: number;
	day?: string;
	file?: string;
	href?: string;
	error?: string;
	startedAt: number;
	finishedAt?: number;
};

const MAX_TASKS = 50;
const MAX_LOGS = 80;
const logDir = join(findRepoRoot(), 'data', 'logs');

type GlobalTaskStore = {
	tasks: Map<string, StudioTask>;
	cancels: Map<string, () => void>;
};

const g = globalThis as unknown as {viupTaskStore?: GlobalTaskStore};
const store: GlobalTaskStore = (g.viupTaskStore ??= {
	tasks: new Map<string, StudioTask>(),
	cancels: new Map<string, () => void>(),
});

const localDay = (d = new Date()) => d.toLocaleDateString('sv');
const timeStamp = (d = new Date()) =>
	d.toLocaleTimeString('en-GB', {hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit'});

export const writeStudioLog = (type: string, message: string) => {
	try {
		mkdirSync(logDir, {recursive: true});
		const file = join(logDir, `${localDay()}.log`);
		appendFileSync(file, `[${timeStamp()}] [${type}] ${message}\n`, 'utf8');
	} catch {
		// Không làm gián đoạn tác vụ chính nếu lỗi ghi file log.
	}
};

const trimOldTasks = () => {
	if (store.tasks.size <= MAX_TASKS) return;
	const sorted = [...store.tasks.values()].sort((a, b) => b.startedAt - a.startedAt);
	for (const extra of sorted.slice(MAX_TASKS)) {
		if (extra.status === 'running') continue;
		store.tasks.delete(extra.id);
		store.cancels.delete(extra.id);
	}
};

export const createTask = (opts: {
	type: TaskType;
	title: string;
	stage?: string;
	progress?: number;
	scriptId?: number;
	day?: string;
	file?: string;
}): StudioTask => {
	const id = `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
	const task: StudioTask = {
		id,
		type: opts.type,
		title: opts.title,
		status: 'running',
		stage: opts.stage ?? 'Đang khởi tạo...',
		progress: opts.progress ?? 5,
		logs: [],
		scriptId: opts.scriptId,
		day: opts.day,
		file: opts.file,
		startedAt: Date.now(),
	};
	store.tasks.set(id, task);
	trimOldTasks();
	writeStudioLog(opts.type, `Bắt đầu: ${opts.title}`);
	return task;
};

export const updateTask = (id: string, patch: Partial<StudioTask>): StudioTask | null => {
	const task = store.tasks.get(id);
	if (!task || task.status === 'cancelled') return null;
	Object.assign(task, patch);
	return task;
};

export const appendTaskLog = (id: string, line: string) => {
	const task = store.tasks.get(id);
	if (!task) return;
	const clean = line.trim();
	if (!clean) return;
	task.logs = [...task.logs.slice(-(MAX_LOGS - 1)), clean];
	writeStudioLog(task.type, clean);
};

export const finishTask = (
	id: string,
	opts?: {stage?: string; href?: string; day?: string; file?: string; scriptId?: number},
) => {
	const task = store.tasks.get(id);
	if (!task || task.status === 'cancelled') return;
	task.status = 'done';
	task.progress = 100;
	task.stage = opts?.stage ?? 'Hoàn tất!';
	if (opts?.href) task.href = opts.href;
	if (opts?.day) task.day = opts.day;
	if (opts?.file) task.file = opts.file;
	if (opts?.scriptId !== undefined) task.scriptId = opts.scriptId;
	task.finishedAt = Date.now();
	store.cancels.delete(id);
	writeStudioLog(task.type, `Hoàn tất: ${task.title}`);
};

export const failTask = (id: string, error: unknown, stage?: string) => {
	const task = store.tasks.get(id);
	if (!task || task.status === 'cancelled') return;
	const msg = error instanceof Error ? error.message : String(error);
	task.status = 'error';
	task.error = msg;
	task.stage = stage ?? 'Thất bại';
	task.finishedAt = Date.now();
	store.cancels.delete(id);
	writeStudioLog(task.type, `Lỗi (${task.title}): ${msg}`);
};

export const attachTaskCancel = (id: string, cancelFn: () => void) => {
	store.cancels.set(id, cancelFn);
};

export const cancelTask = (id: string): boolean => {
	const task = store.tasks.get(id);
	if (!task || task.status !== 'running') return false;
	const cancelFn = store.cancels.get(id);
	store.cancels.delete(id);
	task.status = 'cancelled';
	task.stage = 'Đã hủy theo yêu cầu';
	task.finishedAt = Date.now();
	writeStudioLog(task.type, `Đã hủy: ${task.title}`);
	try {
		cancelFn?.();
	} catch {}
	return true;
};

export const getTask = (id: string): StudioTask | null => store.tasks.get(id) ?? null;

export const listTasks = (): StudioTask[] =>
	[...store.tasks.values()].sort((a, b) => b.startedAt - a.startedAt).slice(0, 30);
