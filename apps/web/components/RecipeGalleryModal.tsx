'use client';

import {RECIPE_CATEGORIES, SHOT_RECIPES, type RecipeCategory, type ShotRecipe} from '@viup/video/recipes';
import {Check, Film, Search, Sparkles, X} from 'lucide-react';
import {useMemo, useState} from 'react';

export function RecipeGalleryModal({
	open,
	currentRecipeId,
	onClose,
	onSelect,
}: {
	open: boolean;
	currentRecipeId?: string;
	onClose: () => void;
	onSelect: (recipe: ShotRecipe) => void;
}) {
	const [category, setCategory] = useState<RecipeCategory | 'all'>('all');
	const [query, setQuery] = useState('');
	const [focused, setFocused] = useState<ShotRecipe | null>(
		() => SHOT_RECIPES.find((r) => r.id === currentRecipeId) ?? SHOT_RECIPES[0] ?? null,
	);

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		return SHOT_RECIPES.filter((r) => {
			if (category !== 'all' && r.category !== category) return false;
			if (!q) return true;
			return (
				r.name.toLowerCase().includes(q) ||
				r.id.toLowerCase().includes(q) ||
				r.scene.toLowerCase().includes(q) ||
				r.intent.toLowerCase().includes(q)
			);
		});
	}, [category, query]);

	if (!open) return null;

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
			<div className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0d111c] shadow-2xl">
				{/* Header */}
				<div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
					<div className="flex items-center gap-2.5">
						<Sparkles className="h-5 w-5 text-cyan-400" />
						<div>
							<h3 className="text-sm font-bold text-white">Thư Viện Shot Recipes & Motion Previews ({SHOT_RECIPES.length})</h3>
							<p className="text-xs text-slate-400">Chọn công thức cú máy chuẩn hóa (scene + camera + transition + SFX)</p>
						</div>
					</div>
					<div className="flex items-center gap-2">
						<div className="relative">
							<Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
							<input
								type="text"
								value={query}
								onChange={(e) => setQuery(e.target.value)}
								placeholder="Tìm recipe..."
								className="w-52 rounded-xl border border-slate-700 bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
							/>
						</div>
						<button
							type="button"
							onClick={onClose}
							className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-white">
							<X className="h-4 w-4" />
						</button>
					</div>
				</div>

				{/* Category Pills */}
				<div className="flex flex-wrap gap-1.5 border-b border-slate-800/80 bg-slate-950/40 px-5 py-2.5">
					<button
						type="button"
						onClick={() => setCategory('all')}
						className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
							category === 'all' ? 'bg-cyan-400 text-slate-950' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
						}`}>
						Tất cả ({SHOT_RECIPES.length})
					</button>
					{RECIPE_CATEGORIES.map((c) => (
						<button
							key={c.id}
							type="button"
							onClick={() => setCategory(c.id)}
							className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
								category === c.id ? 'bg-cyan-400 text-slate-950' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
							}`}>
							{c.label}
						</button>
					))}
				</div>

				{/* Body: Grid + Inspector */}
				<div className="grid flex-1 overflow-hidden lg:grid-cols-12">
					<div className="overflow-y-auto p-4 lg:col-span-8">
						<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
							{filtered.map((r) => {
								const isSelected = currentRecipeId === r.id;
								const isFocused = focused?.id === r.id;
								return (
									<button
										key={r.id}
										type="button"
										onClick={() => setFocused(r)}
										onDoubleClick={() => {
											onSelect(r);
											onClose();
										}}
										className={`group flex flex-col overflow-hidden rounded-xl border text-left transition ${
											isFocused
												? 'border-cyan-400 bg-cyan-500/10 ring-1 ring-cyan-400/50'
												: isSelected
													? 'border-emerald-400/70 bg-emerald-500/10'
													: 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
										}`}>
										<div className="relative aspect-[9/16] w-full overflow-hidden bg-slate-950">
											<img
												src={`/previews/recipes/${r.id}.png`}
												alt={r.name}
												loading="lazy"
												className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
											/>
											{isSelected && (
												<span className="absolute right-2 top-2 rounded-full bg-emerald-400 p-1 text-slate-950 shadow">
													<Check className="h-3 w-3" />
												</span>
											)}
											<span className="absolute bottom-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
												{r.scene}
											</span>
										</div>
										<div className="p-2.5">
											<div className="line-clamp-1 text-xs font-bold text-white">{r.name}</div>
											<div className="mt-0.5 line-clamp-1 font-mono text-[10px] text-slate-400">{r.id}</div>
										</div>
									</button>
								);
							})}
						</div>
					</div>

					{/* Chi tiết Recipe */}
					<div className="flex flex-col justify-between border-t border-slate-800 bg-slate-950/60 p-5 lg:col-span-4 lg:border-l lg:border-t-0">
						{focused ? (
							<div className="space-y-4 overflow-y-auto">
								<div className="flex items-start gap-3">
									<img
										src={`/previews/recipes/${focused.id}.png`}
										alt={focused.name}
										className="h-36 w-20 shrink-0 rounded-lg border border-slate-700 object-cover"
									/>
									<div>
										<span className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
											{focused.category}
										</span>
										<h4 className="mt-1 text-sm font-bold text-white">{focused.name}</h4>
										<p className="font-mono text-[11px] text-slate-400">{focused.id}</p>
										<div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
											<span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-slate-300">
												cam: {focused.defaultCamera}
											</span>
											<span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-slate-300">
												trans: {focused.defaultTransition}
											</span>
											<span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-slate-300">
												sfx: {focused.defaultSfx}
											</span>
										</div>
									</div>
								</div>

								<div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs">
									<div>
										<span className="font-semibold text-cyan-300">Mục đích sử dụng:</span>
										<p className="mt-0.5 text-slate-200">{focused.intent}</p>
									</div>
									<div>
										<span className="font-semibold text-amber-300">Lưu ý tránh lỗi:</span>
										<p className="mt-0.5 text-slate-300">{focused.pitfalls}</p>
									</div>
									<div>
										<span className="font-semibold text-slate-400">Thời lượng gợi ý:</span>{' '}
										<span className="text-slate-200">
											{focused.durationSec[0]}s – {focused.durationSec[1]}s
										</span>
									</div>
								</div>
							</div>
						) : (
							<div className="text-xs text-slate-500">Chọn một Shot Recipe để xem chi tiết.</div>
						)}

						<div className="mt-4 flex gap-2 border-t border-slate-800 pt-4">
							<button
								type="button"
								onClick={onClose}
								className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800">
								Đóng
							</button>
							{focused && (
								<button
									type="button"
									onClick={() => {
										onSelect(focused);
										onClose();
									}}
									className="inline-flex flex-[2] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 hover:brightness-110">
									<Film className="h-3.5 w-3.5" />
									<span>Áp Dụng Shot Recipe</span>
								</button>
							)}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
