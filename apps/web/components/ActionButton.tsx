'use client';

import {Loader2} from 'lucide-react';
import {useTransition} from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

const STYLES: Record<Variant, string> = {
	primary: 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 border-cyan-400/50',
	secondary: 'bg-slate-800/90 text-slate-200 hover:bg-slate-700/90 border-slate-700',
	danger: 'bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 border-rose-500/30',
	ghost: 'bg-transparent text-slate-300 hover:bg-slate-800/80 border-transparent',
};

export function ActionButton({
	action,
	label,
	busyLabel,
	variant = 'secondary',
	confirmText,
	className = '',
	icon,
}: {
	action: () => Promise<void>;
	label: string;
	busyLabel?: string;
	variant?: Variant;
	confirmText?: string;
	className?: string;
	icon?: React.ReactNode;
}) {
	const [pending, startTransition] = useTransition();

	return (
		<button
			type="button"
			disabled={pending}
			onClick={() => {
				if (confirmText && !window.confirm(confirmText)) return;
				startTransition(async () => {
					await action();
				});
			}}
			className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${STYLES[variant]} ${className}`}>
			{pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : icon}
			<span>{pending && busyLabel ? busyLabel : label}</span>
		</button>
	);
}
