'use client';

import {Check, Copy} from 'lucide-react';
import {useState} from 'react';

export function CopyButton({text, label = 'Copy', className = ''}: {text: string; label?: string; className?: string}) {
	const [copied, setCopied] = useState(false);

	return (
		<button
			type="button"
			onClick={async () => {
				try {
					await navigator.clipboard.writeText(text);
					setCopied(true);
					setTimeout(() => setCopied(false), 1500);
				} catch {
					// Bỏ qua nếu clipboard bị chặn.
				}
			}}
			className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
				copied
					? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
					: 'border-slate-700/80 bg-slate-800/80 text-slate-200 hover:border-slate-600 hover:bg-slate-800'
			} ${className}`}>
			{copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5 text-slate-400" />}
			<span>{copied ? 'Đã copy' : label}</span>
		</button>
	);
}
