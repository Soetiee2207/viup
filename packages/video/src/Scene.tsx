import React from 'react';
import {AbsoluteFill, interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/google-fonts/BeVietnamPro';
import {Background} from './Background';
import {Character, type Face} from './Character';
import {TalkingProp} from './Prop';
import {countStep, type Scene as SceneData} from './timeline';
import type {Emotion} from './types';

const {fontFamily} = loadFont('normal', {weights: ['700', '800'], subsets: ['vietnamese', 'latin']});

export type CrabConfig = {image: string; face: Face};

// Vùng màn hình 1080×1920: nhãn/hook ở trên (y≈200–380), vật chính ở giữa (y≈400–1150),
// phụ đề y≈1190–1420, cua nhỏ góc dưới trái. Chừa đáy cho chú thích + nút của Shorts/TikTok.

// Chữ sạch kiểu phim giải thích: trắng, đổ bóng mềm cho dễ đọc trên nền tối (không viền dày kiểu sticker)
export const displayText: React.CSSProperties = {
	fontFamily,
	fontWeight: 800,
	color: 'white',
	textShadow: '0 4px 24px rgba(0,0,0,0.6), 0 2px 4px rgba(0,0,0,0.5)',
	textAlign: 'center',
	lineHeight: 1.15,
	letterSpacing: '-0.01em',
};
// Màu nhấn duy nhất (từ đang đọc, số đếm, hook, nhãn)
export const ACCENT = '#f2b84b';
// Hoạt ảnh xuất hiện: êm, gần như không nảy
export const SOFT = {damping: 20, stiffness: 160};

const Crab: React.FC<{
	crab: CrabConfig;
	width: number;
	emotion: Emotion;
	talk: number;
	lf: number;
	style: React.CSSProperties;
}> = ({crab, width, emotion, talk, lf, style}) => (
	<div style={{position: 'absolute', ...style}}>
		<Character image={crab.image} width={width} face={crab.face} emotion={emotion} talk={talk} lineFrame={lf} />
	</div>
);

// Cua nhỏ thò ra ở góc, phản ứng theo cảm xúc nhưng không nói
const CornerCrab: React.FC<{crab: CrabConfig; emotion: Emotion; lf: number; talk?: number}> = ({crab, emotion, lf, talk = 0}) => {
	const {fps} = useVideoConfig();
	const peek = spring({frame: lf - 6, fps, config: SOFT});
	return (
		<Crab
			crab={crab}
			width={330}
			emotion={emotion}
			talk={talk}
			lf={lf}
			style={{left: 10, top: 1400, transform: `translateY(${(1 - peek) * 400}px)`}}
		/>
	);
};

// Nhãn phẳng: chữ hoa giãn cách + gạch màu nhấn bên dưới, trượt lên nhẹ
const Label: React.FC<{text: string; lf: number; at: number}> = ({text, lf, at}) => {
	const {fps} = useVideoConfig();
	const s = spring({frame: lf - at, fps, config: SOFT});
	return (
		<div style={{position: 'absolute', top: 220, left: 60, right: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: s}}>
			<div
				style={{
					...displayText,
					fontSize: text.length > 14 ? 66 : 80,
					textTransform: 'uppercase',
					letterSpacing: '0.04em',
					transform: `translateY(${(1 - s) * 30}px)`,
				}}
			>
				{text}
			</div>
			<div style={{marginTop: 14, height: 8, width: 160 * s, borderRadius: 4, background: ACCENT}} />
		</div>
	);
};

const Layout: React.FC<{scene: SceneData; crab: CrabConfig; talk: number; lf: number}> = ({scene, crab, talk, lf}) => {
	const {fps} = useVideoConfig();
	const {layout, props, emotion} = scene;
	const seed = `s${scene.index}`;
	const objTalk = scene.speaker === 'object' ? talk : 0;
	const crabTalk = scene.speaker === 'crab' ? talk : 0;

	if (layout === 'crab-closeup') {
		return (
			// translate theo % chiều cao ảnh để mắt cua luôn nằm ở y≈820 (chừa chỗ cho hook 2 dòng) dù ảnh tỉ lệ nào
			<div style={{position: 'absolute', left: '50%', top: 820, transform: `translate(-50%, -${crab.face.eyeY * 100}%)`}}>
				<Character image={crab.image} width={1000} face={crab.face} emotion={emotion} talk={crabTalk} lineFrame={lf} />
			</div>
		);
	}

	if (layout === 'dialogue') {
		// Cua (trái, dưới) nói chuyện với nhân vật khách (phải, trên). Người đang nói to hơn, nghiêng về phía kia.
		const guest = props[0];
		const guestTurn = scene.speaker === 'object';
		const lean = (on: boolean) => spring({frame: lf, fps, config: SOFT}) * (on ? 1 : 0);
		return (
			<>
				<TalkingProp
					icon={guest.icon}
					size={guestTurn ? 600 : 520}
					face={guest.face}
					emotion={guestTurn ? emotion : 'binhthuong'}
					talk={objTalk}
					enter={scene.firstInLine ? lf - 2 : 30}
					seed={`guest`}
					style={{position: 'absolute', left: guestTurn ? 430 : 470, top: guestTurn ? 380 : 420, transform: `rotate(${-6 * lean(guestTurn)}deg)`}}
				/>
				<Crab
					crab={crab}
					width={crabTalk ? 600 : 520}
					emotion={crabTalk ? emotion : 'binhthuong'}
					talk={crabTalk}
					lf={lf}
					style={{left: -40, top: crabTalk ? 600 : 660, transform: `rotate(${4 + 4 * lean(!guestTurn)}deg)`}}
				/>
			</>
		);
	}

	if (layout === 'crab-presents') {
		const [main, ...rest] = props;
		return (
			<>
				<Crab
					crab={crab}
					width={560}
					emotion={emotion}
					talk={crabTalk}
					lf={lf}
					style={{left: -20, top: 560}}
				/>
				<TalkingProp
					icon={main.icon}
					size={520}
					face={main.face}
					emotion={emotion}
					talk={objTalk}
					enter={lf - 3}
					seed={`${seed}-0`}
					style={{position: 'absolute', left: 510, top: 400}}
				/>
				{rest.slice(0, 2).map((p, i) => (
					<TalkingProp
						key={i}
						icon={p.icon}
						size={230}
						face={false}
						emotion={emotion}
						talk={0}
						enter={lf - 8 - i * 4}
						seed={`${seed}-${i + 1}`}
						style={{position: 'absolute', left: 560 + i * 250, top: 900}}
					/>
				))}
			</>
		);
	}

	if (layout === 'versus') {
		const [a, b] = props;
		const half = (scene.to - scene.from) / 2;
		const slide = (delay: number) => spring({frame: lf - delay, fps, config: SOFT});
		const vs = spring({frame: lf - 9, fps, config: SOFT});
		return (
			<>
				{[a, b].map((p, i) => (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: i === 0 ? 50 : 600,
							top: i === 0 ? 470 : 640,
							transform: `translateX(${(1 - slide(i * 3)) * (i === 0 ? -700 : 700)}px)`,
						}}
					>
						<TalkingProp
							icon={p.icon}
							size={430}
							face={p.face}
							emotion={emotion}
							talk={(lf < half) === (i === 0) ? objTalk : 0}
							enter={lf}
							seed={`${seed}-${i}`}
						/>
					</div>
				))}
				<div
					style={{
						...displayText,
						position: 'absolute',
						left: 0,
						right: 0,
						top: 720,
						fontSize: 120,
						fontWeight: 700,
						color: ACCENT,
						opacity: vs,
						transform: `scale(${0.8 + 0.2 * vs})`,
					}}
				>
					VS
				</div>
				<CornerCrab crab={crab} emotion={emotion} lf={lf} talk={crabTalk} />
			</>
		);
	}

	if (layout === 'count') {
		const p = props[0];
		const n = Math.min(p.count, 9);
		const step = countStep(n);
		const cols = n <= 3 ? n : n === 4 ? 2 : 3;
		const size = n === 1 ? 560 : n <= 3 ? 290 : n === 4 ? 330 : n <= 6 ? 290 : 250;
		const shown = Math.max(0, Math.min(n, Math.floor((lf - 4) / step) + 1));
		const numPop = spring({frame: lf - 4 - (shown - 1) * step, fps, config: SOFT});
		return (
			<>
				<div
					style={{
						...displayText,
						position: 'absolute',
						left: 0,
						right: 0,
						top: scene.label ? 400 : 300,
						fontSize: 220,
						color: ACCENT,
						fontVariantNumeric: 'tabular-nums',
						opacity: shown > 0 ? 1 : 0,
						transform: `scale(${0.9 + 0.1 * numPop})`,
					}}
				>
					{shown}
				</div>
				<div
					style={{
						position: 'absolute',
						left: 40,
						right: 40,
						top: 690,
						height: 470,
						display: 'grid',
						gridTemplateColumns: `repeat(${cols}, ${size}px)`,
						justifyContent: 'center',
						alignContent: 'center',
						gap: 10,
					}}
				>
					{Array.from({length: n}, (_, i) => (
						<TalkingProp
							key={i}
							icon={p.icon}
							size={size}
							face={p.face}
							emotion={emotion}
							talk={objTalk}
							enter={lf - 4 - i * step}
							seed={`${seed}-${i}`}
						/>
					))}
				</div>
				<CornerCrab crab={crab} emotion={emotion} lf={lf} talk={crabTalk} />
			</>
		);
	}

	// object-hero: vật chính chiếm màn hình, vật phụ nhỏ hai bên, cua nhỏ ở góc
	const [main, ...rest] = props;
	return (
		<>
			<TalkingProp
				icon={main.icon}
				size={680}
				face={main.face}
				emotion={emotion}
				talk={objTalk}
				enter={lf - 2}
				seed={`${seed}-0`}
				style={{position: 'absolute', left: 200, top: 420}}
			/>
			{rest.slice(0, 2).map((p, i) => (
				<TalkingProp
					key={i}
					icon={p.icon}
					size={280}
					face={p.face}
					emotion={emotion}
					talk={0}
					enter={lf - 8 - i * 4}
					seed={`${seed}-${i + 1}`}
					style={{position: 'absolute', left: i === 0 ? 20 : 780, top: i === 0 ? 420 : 860}}
				/>
			))}
			<CornerCrab crab={crab} emotion={emotion} lf={lf} talk={crabTalk} />
		</>
	);
};

// Một cảnh kín màn hình: nền động + bố cục + nhãn, đặt trong "máy quay" (Ken Burns, zoom-punch, lắc)
export const Scene: React.FC<{scene: SceneData; crab: CrabConfig; talk: number}> = ({scene, crab, talk}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const lf = frame - scene.from;
	const len = Math.max(1, scene.to - scene.from);

	const punch = 1 - spring({frame: lf, fps, config: SOFT});
	const ken = interpolate(lf, [0, len], [0, 0.05], {extrapolateRight: 'clamp'});
	const scale = 1.06 + ken + punch * 0.04;
	// Rung rất nhẹ lúc đầu câu ngạc nhiên (không lắc mạnh kiểu hoạt hình)
	const amp = scene.emotion === 'ngacnhien' && scene.firstInLine && lf < 10 ? 6 * (1 - lf / 10) : 0;
	const dx = (random(`shx${frame}`) - 0.5) * 2 * amp;
	const dy = (random(`shy${frame}`) - 0.5) * 2 * amp;
	const tilt = Math.sin(frame / 60 + scene.index) * 0.3;

	return (
		<AbsoluteFill style={{overflow: 'hidden'}}>
			<AbsoluteFill style={{transform: `translate(${dx}px, ${dy}px) scale(${scale}) rotate(${tilt}deg)`}}>
				<Background kind={scene.bg} emotion={scene.emotion} seed={scene.index} />
				<Layout scene={scene} crab={crab} talk={talk} lf={lf} />
			</AbsoluteFill>
			{scene.label && <Label text={scene.label} lf={lf} at={scene.labelAt} />}
		</AbsoluteFill>
	);
};
