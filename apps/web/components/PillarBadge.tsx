import {PILLAR_LABEL} from '@/lib/pillars';

const PILLAR_STYLES: Record<string, string> = {
	'weird-mystery': 'border-violet-500/35 bg-violet-500/15 text-violet-300',
	'dark-psych': 'border-rose-500/35 bg-rose-500/15 text-rose-300',
	'bizarre-fact': 'border-cyan-500/35 bg-cyan-500/15 text-cyan-300',
	'internet-lore': 'border-amber-500/35 bg-amber-500/15 text-amber-300',
};

export function PillarBadge({pillar}: {pillar: string}) {
	const style = PILLAR_STYLES[pillar] ?? 'border-slate-700 bg-slate-800 text-slate-300';
	const label = PILLAR_LABEL[pillar] ?? pillar;
	return (
		<span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style}`}>
			{label}
		</span>
	);
}
