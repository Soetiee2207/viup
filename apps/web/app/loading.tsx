export default function Loading() {
	return (
		<div className="space-y-6 animate-pulse">
			<div className="h-28 rounded-2xl border border-slate-800 bg-[#111520]" />
			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				{[0, 1, 2, 3].map((i) => (
					<div key={i} className="h-28 rounded-2xl border border-slate-800 bg-[#111520]" />
				))}
			</div>
			<div className="grid gap-6 lg:grid-cols-2">
				<div className="h-64 rounded-2xl border border-slate-800 bg-[#111520]" />
				<div className="h-64 rounded-2xl border border-slate-800 bg-[#111520]" />
			</div>
		</div>
	);
}
