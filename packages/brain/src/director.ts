// Pass 2: Motion & Sound Director — chọn Shot Recipe, Camera 2.5D, Transition, SFX và VisualData từ Motion.md + Shot Recipes.
import type {Db} from '@viup/core';
import {formatRecipesForPrompt, getRecipe} from '@viup/video/recipes';
import {loadStylePack} from '@viup/video/styles';
import type {Beat, Camera, CaptionPreset, Pose, SceneArchetype, Sfx, Transition, VideoSpec} from '@viup/video/types';
import {generateJson} from './agy.ts';
import type {Format} from './formats.ts';
import {iconNames} from './validate.ts';
import type {Draft} from './write.ts';

const CAMERAS: Camera[] = [
	'wide',
	'closeup',
	'pan-left',
	'pan-right',
	'zoom-punch',
	'shake',
	'dolly-in',
	'dolly-out',
	'dutch-tilt',
	'whip-push',
	'handheld-breath',
];

const SCENES: SceneArchetype[] = [
	'hook-slam',
	'narrator-stage',
	'evidence-board',
	'map-pin',
	'timeline',
	'stat-reveal',
	'split-compare',
	'chat-bubble',
	'dialogue-stage',
	'object-spotlight',
	'mind-blown',
	'debate-cta',
	'flow-diagram',
	'meter-gauge',
	'spotlight-redact',
];

const TRANSITIONS: Transition[] = ['cut', 'slide', 'zoom', 'flash', 'spin', 'whip-left', 'whip-right', 'iris', 'glitch-cut', 'wipe-up'];
const POSES: Pose[] = ['idle', 'point', 'think', 'shock', 'shrug', 'whisper', 'mindblown', 'hold-prop'];
const SFX_LIST: (Sfx | 'none')[] = [
	'whoosh',
	'whoosh-soft',
	'pop',
	'boing',
	'ding',
	'scratch',
	'vine-boom',
	'sub-drop',
	'riser',
	'glitch',
	'typing',
	'record-scratch',
	'shutter',
	'tick',
	'radar-ping',
	'paper-slide',
	'none',
];
const CAPTION_PRESETS: CaptionPreset[] = ['neon-pop', 'box-highlight', 'mystery-glow', 'comic-slam'];

const SCHEMA = {
	type: 'object',
	properties: {
		captionPreset: {type: 'string', enum: CAPTION_PRESETS},
		directedLines: {
			type: 'array',
			items: {
				type: 'object',
				properties: {
					lineIndex: {type: 'integer', minimum: 0},
					pose: {type: 'string', enum: POSES},
					camera: {type: 'string', enum: CAMERAS},
					beats: {
						type: 'array',
						minItems: 1,
						maxItems: 3,
						items: {
							type: 'object',
							properties: {
								from: {type: 'string'},
								recipe: {type: 'string'},
								scene: {type: 'string', enum: SCENES},
								pose: {type: 'string', enum: POSES},
								camera: {type: 'string', enum: CAMERAS},
								transition: {type: 'string', enum: TRANSITIONS},
								sfx: {type: 'string', enum: SFX_LIST},
								preCutSfx: {type: 'string', enum: ['riser', 'whoosh-soft', 'none']},
								label: {type: 'string'},
								props: {
									type: 'array',
									maxItems: 2,
									items: {
										type: 'object',
										properties: {icon: {type: 'string'}, count: {type: 'integer', minimum: 1, maximum: 9}},
										required: ['icon'],
									},
								},
								visualData: {
									type: 'object',
									properties: {
										badge: {type: 'string'},
										location: {type: 'string'},
										coords: {type: 'string'},
										ctaQuestion: {type: 'string'},
										cards: {
											type: 'array',
											maxItems: 4,
											items: {
												type: 'object',
												properties: {title: {type: 'string'}, note: {type: 'string'}, icon: {type: 'string'}, cueWord: {type: 'string'}},
												required: ['title'],
											},
										},
										stat: {
											type: 'object',
											properties: {
												value: {type: 'number'},
												unit: {type: 'string'},
												suffix: {type: 'string'},
												bars: {
													type: 'array',
													maxItems: 4,
													items: {
														type: 'object',
														properties: {label: {type: 'string'}, value: {type: 'number'}, cueWord: {type: 'string'}},
														required: ['label', 'value'],
													},
												},
											},
											required: ['value'],
										},
										compare: {
											type: 'object',
											properties: {
												leftTitle: {type: 'string'},
												leftText: {type: 'string'},
												leftIcon: {type: 'string'},
												rightTitle: {type: 'string'},
												rightText: {type: 'string'},
												rightIcon: {type: 'string'},
											},
											required: ['leftTitle', 'rightTitle'],
										},
										messages: {
											type: 'array',
											maxItems: 3,
											items: {
												type: 'object',
												properties: {sender: {type: 'string'}, text: {type: 'string'}, isSelf: {type: 'boolean'}, cueWord: {type: 'string'}},
												required: ['sender', 'text'],
											},
										},
										flowSteps: {
											type: 'array',
											maxItems: 4,
											items: {
												type: 'object',
												properties: {title: {type: 'string'}, note: {type: 'string'}, icon: {type: 'string'}, cueWord: {type: 'string'}},
												required: ['title'],
											},
										},
										meter: {
											type: 'object',
											properties: {
												label: {type: 'string'},
												value: {type: 'number'},
												max: {type: 'number'},
												unit: {type: 'string'},
												levelText: {type: 'string'},
											},
											required: ['label', 'value'],
										},
										dossier: {
											type: 'object',
											properties: {
												header: {type: 'string'},
												lines: {
													type: 'array',
													maxItems: 4,
													items: {
														type: 'object',
														properties: {text: {type: 'string'}, redacted: {type: 'boolean'}, cueWord: {type: 'string'}},
														required: ['text'],
													},
												},
											},
											required: ['lines'],
										},
									},
								},
							},
							required: ['recipe', 'scene', 'camera', 'transition'],
						},
					},
				},
				required: ['lineIndex', 'pose', 'camera', 'beats'],
			},
		},
	},
	required: ['captionPreset', 'directedLines'],
};

const SYSTEM = `Bạn là Motion & Sound Director chuyên nghiệp cho video dọc TikTok 9:16 2D/2.5D thuần code.
Nhiệm vụ của bạn KHÔNG phải viết lại lời thoại — bạn nhận bản lời thoại đã duyệt và thiết kế ĐẠO DIỄN HÌNH ẢNH + ÂM THANH cho từng câu:
1. Chọn "recipe" phù hợp nhất từ Shot Recipe Catalog cho từng beat. Không lặp cùng 1 recipe hoặc 1 scene ở 2 beat liền kề.
2. Điền đầy đủ "visualData" khớp chính xác với kiểu scene của recipe:
   - flow-diagram -> điền visualData.flowSteps (3–4 bước)
   - meter-gauge -> điền visualData.meter
   - spotlight-redact -> điền visualData.dossier (3–4 dòng, 1–2 dòng redacted: true)
   - evidence-board / timeline -> điền visualData.cards
   - stat-reveal -> điền visualData.stat
   - split-compare -> điền visualData.compare
   - chat-bubble -> điền visualData.messages
   - map-pin -> điền visualData.location + coords
   - debate-cta -> điền visualData.ctaQuestion
3. Tận dụng "cueWord": với các mục trong flowSteps / cards / bars / messages / dossier.lines, gán "cueWord" = 1–2 từ CHÉP Y NGUYÊN từ câu thoại tương ứng để đồ họa bật ra khớp từng mili-giây giọng đọc.
4. Nếu câu thoại ≥ 11 chữ, chia 2–3 beats. Beat đầu KHÔNG có "from"; mọi beat sau BẮT BUỘC có "from" = cụm 1–3 từ chép y nguyên theo đúng thứ tự trong câu.
5. Giữ nhãn "label" và "badge" ngắn gọn ≤ 24 ký tự để không tràn khung TikTok Safe-Zone.`;

type DirectedLineOut = {
	lineIndex: number;
	pose: Pose;
	camera: Camera;
	beats: Beat[];
};

export const directSpec = async (
	db: Db,
	opts: {topic: string; formatId?: string; spec: VideoSpec; stylePackId?: string},
): Promise<VideoSpec> => {
	const pack = loadStylePack(opts.stylePackId ?? opts.spec.stylePack, opts.formatId);
	const recipesGuide = formatRecipesForPrompt(pack.preferredRecipes);
	const linesSummary = opts.spec.lines
		.map((l, i) => `${i}. [${l.speaker ?? 'host'} | ${l.emotion ?? 'binhthuong'} | ${l.delivery ?? ''}] ${l.text}`)
		.join('\n');

	const prompt = `CHỦ ĐỀ: ${opts.topic}
STYLE PACK: ${pack.name} (id: ${pack.id}, mood: ${pack.mood}, captionPreset: ${pack.captionPreset})
${pack.instructions}

DANH SÁCH CÂU THOẠI CẦN ĐẠO DIỄN (giữ nguyên số lượng và thứ tự lineIndex 0..${opts.spec.lines.length - 1}):
${linesSummary}

${opts.spec.guest ? `CÓ NHÂN VẬT PHỤ (guest): ${opts.spec.guest.name} (${opts.spec.guest.role ?? ''}) -> có thể dùng recipe dialogue-duo-banter cho câu speaker="guest".` : 'KHÔNG CÓ NHÂN VẬT PHỤ -> không dùng dialogue-stage.'}

--- SHOT RECIPES CATALOG (★ là ưu tiên cho Style Pack này) ---
${recipesGuide}

--- DANH SÁCH ICON HỢP LỆ ---
${iconNames().slice(0, 320).join(', ')}`;

	const out = await generateJson<{captionPreset: CaptionPreset; directedLines: DirectedLineOut[]}>(db, {
		tier: 'high',
		system: SYSTEM,
		prompt,
		schema: SCHEMA,
	});

	const byIndex = new Map(out.directedLines.map((d) => [d.lineIndex, d]));
	const nextLines = opts.spec.lines.map((line, i) => {
		const dir = byIndex.get(i);
		if (!dir || !dir.beats?.length) return line;
		const cleanBeats: Beat[] = dir.beats.map((b, bi) => {
			const recipe = getRecipe(b.recipe);
			const nextBeat: Beat = {
				...b,
				scene: b.scene ?? recipe?.scene ?? 'narrator-stage',
				camera: b.camera ?? recipe?.defaultCamera ?? dir.camera,
				transition: b.transition ?? recipe?.defaultTransition ?? 'slide',
				sfx: b.sfx ?? recipe?.defaultSfx ?? 'whoosh',
			};
			if (bi === 0) delete nextBeat.from;
			return nextBeat;
		});
		return {
			...line,
			pose: dir.pose ?? line.pose,
			camera: dir.camera ?? line.camera,
			beats: cleanBeats,
		};
	});

	return {
		...opts.spec,
		stylePack: pack.id,
		mood: opts.spec.mood ?? pack.mood,
		captionPreset: out.captionPreset ?? pack.captionPreset,
		beatSync: opts.spec.beatSync ?? pack.beatSync,
		lines: nextLines,
	};
};

export const directDraft = async (
	db: Db,
	opts: {topic: string; format: Format; draft: Draft; stylePackId?: string},
): Promise<Draft> => {
	const spec = await directSpec(db, {
		topic: opts.topic,
		formatId: opts.format.id,
		spec: opts.draft.spec,
		stylePackId: opts.stylePackId,
	});
	return {...opts.draft, spec};
};
