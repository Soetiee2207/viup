# VIUP Studio — Kế Hoạch Nâng Cấp Hệ Thống Làm Video (Handoff cho Hydrogen)

> **Mục tiêu:** Nâng cấp toàn diện engine sản xuất video 2D thuần code của `viup` (`@viup/video`, `@viup/brain`, `tools/music`, `apps/web`) từ mức **"ghép 12 scene cố định + chữ/icon"** lên thành **AI Motion Director System** có:
> 1. Thư viện **Shot Recipe Cards** có chủ đích điện ảnh & **Motion Preview Gallery** (ưu tiên nghiên cứu từ `video-shotcraft`),
> 2. **Cinematic 2.5D Camera Rig**, **Beat-Synced Cuts** & **Multi-Layer Sound Design**,
> 3. **Thư viện Remotion Primitives + `@remotion/transitions` + Caption Presets**,
> 4. **Vector Explainer & Voice-Over Cue Sync** (kiểu `Motion Canvas`),
> 5. **Style Packs `Motion.md`** + **2-Pass Director Pipeline** (kiểu `OpenMotion` & `Marketing Videos`),
> 6. **Vòng lặp Visual QA & Auto-Fix** — AI tự xem frame stills đã render, đánh giá lỗi thị giác rồi tự sửa `VideoSpec` (kiểu `GiveMotion`).
>
> **Nguyên tắc bất biến:** 100% **2D/2.5D thuần code** (HTML/CSS/SVG + GSAP + Remotion), chạy nhẹ & deterministic trên Windows, **không dùng WebGL/Three.js**.

---

## 1. Bảng Ánh Xạ 6 Nguồn Tham Khảo → Nâng Cấp Cụ Thể Cho `viup`

| # | Nguồn tham khảo | Tinh hoa cốt lõi học hỏi | Lỗ hổng hiện tại trong `viup` | Giải pháp áp dụng vào `viup` |
|---|---|---|---|---|
| **1** | **`video-shotcraft`** *(Ưu tiên #1)* | - 152 shot recipes có cấu trúc (intent, params, pitfalls).<br>- 209 motion previews trực quan.<br>- Cinematic 2.5D camera, beat-synced cuts, multi-layer sound design.<br>- Dạy AI đạo diễn từng cảnh thay vì ghép chữ & ảnh. | - `write.ts` chỉ mô tả 12 tên scene bằng 1 dòng text.<br>- `SceneStage.tsx` chỉ scale/pan 2D phẳng.<br>- `timeline.ts` cắt cảnh theo từ, bỏ qua BPM của `make_loop.py`.<br>- SFX rời rạc, chưa có pre-cut riser/whoosh & micro-SFX.<br>- `/studio/[id]` chọn scene bằng dropdown chữ, không có preview động. | - **Epic V1:** `ShotRecipe` Registry (30+ recipes chuẩn hóa) inject vào AI Director.<br>- **Epic V2:** `CameraRig.tsx` 2.5D 3 lớp parallax + tilt/dolly/whip-pan/focus-pull.<br>- **Epic V3:** Xuất `*.beats.json` từ `make_loop.py`, snap-to-beat trong `timeline.ts` + multi-layer SFX.<br>- **Epic V6:** Shot Recipe & Motion Preview Gallery ngay trên Web Studio. |
| **2** | **`Remotion`** | - Kiến trúc component React tái sử dụng.<br>- `@remotion/transitions`, effects, captions, sound effects.<br>- Template & ví dụ thực tế chuẩn hóa. | - `Short.tsx` tự viết 5 transition thô (`slide`/`zoom`/`flash`/`spin`/`cut`).<br>- Các scene lặp code UI card/counter/arrow.<br>- `Subtitle.tsx` chỉ có 1 kiểu hiển thị duy nhất. | - **Epic V1:** Cài `@remotion/transitions` (`4.0.535`) + custom presentations (`whipPan`, `irisReveal`, `glitchCut`, `inkWipe`).<br>- Tách thư viện `packages/video/src/primitives/` tái sử dụng.<br>- **Epic V2:** Nâng cấp `Subtitle.tsx` với 4 Caption Presets theo mood + nhấn mạnh từ khóa. |
| **3** | **`Motion Canvas Examples`** | - Animation vector (trim path, hình học, sơ đồ).<br>- Parallax & dynamic lighting.<br>- Đồng bộ chặt animation với voice-over (`waitUntil`).<br>- Biến thông tin trừu tượng thành hình ảnh chuyển động. | - Thiếu scene trực quan hóa quy trình/nhân-quả/mức độ.<br>- `Background.tsx` có ánh sáng tĩnh cố định tâm.<br>- Micro-elements (card, bar, tin nhắn) hiện theo delay cố định, chưa khớp chính xác từ giọng đọc. | - **Epic V2:** Thêm 3 vector explainer scenes (`flow-diagram`, `meter-gauge`, `spotlight-redact`) + `DynamicLighting.tsx` phản ứng theo `talk` & `mood`.<br>- **Epic V3:** Hỗ trợ `cueWord` trong `VisualData` → `timeline.ts` giải ra `cueFrame` khớp từng mili-giây voice-over. |
| **4** | **`OpenMotion`** | - Chuyển video tham chiếu thành motion graphics chỉnh sửa được.<br>- Hệ thống hướng dẫn **`Motion.md`** tách biệt style khỏi code.<br>- Hỗ trợ coding agent tái tạo cấu trúc pacing/visual. | - Phong cách (màu, font, nhịp cắt, camera, SFX) bị hardcode rải rác trong `.tsx` và prompt `write.ts`.<br>- Chưa có cách định nghĩa Style Pack theo series hay phân tích video mẫu. | - **Epic V4:** Hệ thống `packages/video/styles/*.motion.md` (4 Style Packs dựng sẵn) làm Style Guide cho cả AI Director lẫn Renderer.<br>- Tool `analyze-ref.ts` dùng FFmpeg + `agy` phân tích video mẫu `.mp4` ra bản nháp `*.motion.md`. |
| **5** | **`Marketing Videos`** | - Quy trình chuẩn: Composition → Motion Design → Sound Design.<br>- Tách bạch bước viết nội dung và bước đạo diễn motion.<br>- Bộ video mẫu chuẩn & thành phần tái sử dụng. | - `write.ts` nhồi cả biên kịch + đạo diễn hình ảnh + visualData vào 1 lần gọi JSON → AI hay làm sơ sài phần visual. | - **Epic V4:** Nâng cấp **2-Pass Director Pipeline** (Pass 1: Copywriter & Hook; Pass 2: Motion & Sound Director dùng `Motion.md` + `Shot Recipes`).<br>- Tạo bộ **Golden Reference Specs** (`packages/video/examples/`) để regression-test. |
| **6** | **`GiveMotion`** | - Render deterministic từ web code.<br>- **Agent Self-Correction Loop:** AI tự xem frame đã render, kiểm tra tràn chữ / đè bố cục / nhịp hình rồi tự sửa code/spec. | - `qa.ts` hiện chỉ chấm điểm văn bản (`text-only`).<br>- Đã có `--stills` tạo `sheet.png` nhưng AI không hề kiểm tra hình ảnh thực tế trước khi render MP4. | - **Epic V5:** Xây dựng **`visual-qa.ts`**: render stills kèm `--safe-zone-guide`, gửi `sheet.png` cho `agy` kiểm tra bố cục/chữ/Safe-Zone, sinh JSON Patch tự sửa `VideoSpec` (tối đa 2 vòng) + nút chạy trên `/studio/[id]`. |

---

## 2. Kiến Trúc Tổng Quan Hệ Thống Video Mới (`VideoSpec v3`)

```mermaid
flowchart LR
    STYLE["styles/*.motion.md<br/>(Style Packs)"] --> PASS2
    RECIPES["recipes/*.ts<br/>(30+ Shot Recipes)"] --> PASS2
    TOPIC["Chủ đề / Trend / Nguồn"] --> PASS1["Pass 1: Copywriter<br/>(write.ts — lời thoại + facts)"]
    PASS1 --> PASS2["Pass 2: Motion & Sound Director<br/>(director.ts — recipes + cues + sfx)"]
    PASS2 --> SPEC["VideoSpec v3<br/>(tương thích ngược v2)"]
    SPEC --> TTS["TTS + Align + Beats<br/>(voice.wav + manifest + *.beats.json)"]
    TTS --> STILLS["Render Stills<br/>(--stills --safe-zone-guide)"]
    STILLS --> VQA["Visual QA Loop<br/>(visual-qa.ts — AI xem frame & auto-patch)"]
    VQA -->|"Cần sửa (≤ 2 vòng)"| SPEC
    VQA -->|"Pass"| RENDER["Remotion Render<br/>(CameraRig 2.5D + Transitions + Multi-SFX)"]
    RENDER --> MP4["MP4 9:16 + Web Studio Preview"]
```

> [!IMPORTANT]
> **Tương thích ngược bắt buộc:** Mọi trường mới trong `VideoSpec v3` (`stylePack`, `recipe`, `cueWord`, `lighting`, `captionPreset`, `sfxCue`, `cameraRig`) đều phải là **optional**. Toàn bộ kịch bản `VideoSpec v2` cũ trong SQLite và `out/specs/` phải render bình thường không lỗi.

---

## 3. Danh Sách Tasks Chi Tiết Cho Hydrogen (Thực hiện theo thứ tự V1 → V6)

---

### EPIC V1 (Ưu tiên #1): Shot Recipe Cards & Thư Viện Remotion Primitives + Transitions
**Tham khảo:** `video-shotcraft` (Shot Recipe Cards), `Remotion` (Reusable Components & `@remotion/transitions`).
**Mục tiêu:** Thay đổi cách AI và engine tạo cảnh — mỗi beat sử dụng một **Shot Recipe** có mục đích rõ ràng, thông số chuẩn hóa, transition chuyên nghiệp và các UI/motion primitives tái sử dụng.

- [x] **V1.1 — Xây dựng thư viện Reusable Motion Primitives (`packages/video/src/primitives/`)**
  - Tách các thành phần lặp lại thành bộ primitives dùng chung, thuần SVG/HTML + GSAP (`easeAt` / `staggerAt`):
    - `KineticText.tsx`: hỗ trợ 4 kiểu reveal chữ (`slam`, `word-stagger`, `mask-rise`, `type-glitch`) + tự động scale font tránh tràn khung 9:16.
    - `AnimatedCounter.tsx`: chạy số mượt với format tiếng Việt (`1.250`, `99,4%`, `+300x`), kèm hiệu ứng pop khi đạt đích.
    - `RedThreadPath.tsx`: vẽ đường SVG nối 2 điểm / hình học tự vẽ bằng `stroke-dashoffset` (dùng cho bảng chứng cứ, bản đồ, sơ đồ).
    - `CalloutArrow.tsx`: mũi tên vẽ tay cong kèm nhãn chú thích chỉ thẳng vào đối tượng.
    - `HighlighterSweep.tsx`: vệt bút dạ quang quét ngang làm nổi bật từ khóa quan trọng.
    - `GlassCard.tsx`: khung thẻ dark-glass có viền sáng theo `mood`, bóng đổ sâu, không bị dính lề TikTok Safe-Zone.
    - `GlitchFrame.tsx`: hiệu ứng RGB chromatic split + scanline nhẹ (dùng cho hook, twist, mood `eerie`/`mystery`).
  - Export tập trung tại `packages/video/src/primitives/index.ts`.

- [x] **V1.2 — Xây dựng Shot Recipe Registry (`packages/video/src/recipes/`)**
  - Định nghĩa kiểu `ShotRecipe` (`packages/video/src/recipes/types.ts`):
    ```ts
    export type RecipeCategory = 'hook' | 'setup' | 'evidence' | 'data' | 'compare' | 'dialogue' | 'explainer' | 'twist' | 'cta';
    export type ShotRecipe = {
      id: string;                     // VD: 'hook-impact-slam', 'evidence-red-thread', 'data-bar-race'
      name: string;                   // Tên tiếng Việt hiển thị trên Studio
      category: RecipeCategory;
      scene: SceneArchetype;          // Map tới scene renderer tương ứng
      intent: string;                 // Khi nào nên dùng cú máy này (cho AI Director đọc)
      pitfalls: string;               // Lỗi cần tránh (VD: "label <= 5 từ, tối đa 3 cards")
      defaultCamera: Camera;
      defaultTransition: Transition;
      defaultSfx: Sfx | 'none';
      preCutSfx?: 'riser' | 'whoosh' | 'none';
      durationSec: [number, number];  // Khoảng thời lượng lý tưởng, VD: [1.5, 3.0]
      moods?: Mood[];                 // Mood phù hợp nhất
      sampleVisualData?: VisualData;  // Dữ liệu mẫu để render Motion Preview
      sampleLabel?: string;
    };
    ```
  - Tạo tối thiểu **30 Shot Recipes** phủ đủ 9 nhóm (`hook`, `setup`, `evidence`, `data`, `compare`, `dialogue`, `explainer`, `twist`, `cta`) trong `packages/video/src/recipes/catalog.ts`, kèm helper:
    - `getRecipe(id)` — tra cứu recipe + fallback an toàn.
    - `formatRecipesForPrompt(stylePack?)` — nén danh sách recipes thành bảng chỉ dẫn gọn (~1200–1800 token) để nạp vào AI Director prompt.

- [x] **V1.3 — Tích hợp `@remotion/transitions` & Custom Transitions (`packages/video/src/motion/transitions.tsx`)**
  - Cài `@remotion/transitions@4.0.535` vào `packages/video/package.json` (khớp đúng version `remotion@4.0.535`).
  - Mở rộng type `Transition` trong `packages/video/src/types.ts`:
    `'cut' | 'slide' | 'zoom' | 'flash' | 'spin' | 'whip-left' | 'whip-right' | 'iris' | 'glitch-cut' | 'wipe-up'`
  - Xây dựng presentation tùy biến (`whipPan` có directional blur nhẹ, `irisReveal` bằng CSS `clip-path: circle(...)`, `glitchCut` nháy RGB 3 frame, `wipeUp`) và cập nhật `Short.tsx` dùng chung một bộ transition engine sạch sẽ, deterministic.

---

### EPIC V2 (Ưu tiên #1): Cinematic 2.5D Camera Rig, Dynamic Lighting & Vector Explainer Scenes
**Tham khảo:** `video-shotcraft` (Cinematic Camera), `Motion Canvas Examples` (Vector Animation, Parallax, Lighting), `Remotion` (Captions).
**Mục tiêu:** Tạo chiều sâu điện ảnh 2.5D (nhưng vẫn 100% 2D thuần code nhẹ máy), ánh sáng động theo câu chuyện, thêm 3 scene trực quan hóa thông tin vector và 4 preset phụ đề TikTok.

- [x] **V2.1 — Xây dựng `CameraRig.tsx` 2.5D Parallax (`packages/video/src/motion/CameraRig.tsx`)**
  - Mở rộng `Camera` trong `packages/video/src/types.ts`: giữ 6 kiểu cũ (`wide`, `closeup`, `pan-left`, `pan-right`, `zoom-punch`, `shake`) và bổ sung 5 cú máy điện ảnh:
    - `dolly-in`: tiến máy dần vào chủ thể kèm tăng nhẹ chiều sâu parallax.
    - `dolly-out`: lùi máy mở rộng bối cảnh (rất hợp lúc giải thích bức tranh lớn).
    - `dutch-tilt`: nghiêng khung máy `-3.5deg → +2deg` chậm rãi (cho `eerie` / `mystery`).
    - `whip-push`: đẩy máy nhanh + overshoot đàn hồi kiểu motion graphics.
    - `handheld-breath`: rung thở cực nhẹ (Perlin/sin tổ hợp) tạo cảm giác sống động, không bị cứng như ảnh tĩnh.
  - Hỗ trợ **3 lớp parallax (`bg` 0.35x, `mid` 1.0x, `fg` 1.3x)** bằng CSS transform + `perspective(1200px)` (nhẹ CPU/GPU, không dùng WebGL).
  - Thay thế logic camera đơn giản trong `SceneStage.tsx` bằng `CameraRig.tsx`.

- [x] **V2.2 — Thêm Layer Ánh Sáng Động (`packages/video/src/motion/DynamicLighting.tsx`)**
  - Tách hiệu ứng ánh sáng thành layer riêng chồng lên `Background.tsx` & dưới `Subtitle`:
    - **Voice-Reactive Ambient Glow:** Độ sáng quầng đèn nền thở nhẹ theo `talk` (voice envelope) để hình ảnh "sống" cùng giọng đọc.
    - **Mood Shift & Twist Rim Light:** Tự đổi màu ánh sáng viền khi vào cảnh `mind-blown` hoặc `eerie` (chuyển sang đỏ/tím kịch tính + siết vignette).
    - **Sweeping Spotlight:** Luồng đèn quét mềm theo tiến độ scene cho các cảnh điều tra/bí ẩn.

- [x] **V2.3 — Thêm 3 Vector Explainer Scenes kiểu Motion Canvas (`packages/video/src/scenes/`)**
  - Mở rộng `SceneArchetype` trong `packages/video/src/types.ts` thêm 3 loại (tổng **15 scenes**):
    1. `flow-diagram` (`FlowDiagramScene.tsx`): Sơ đồ 3–4 bước nguyên nhân → kết quả / quy trình tâm lý bằng node hình học vector + mũi tên tự vẽ (`RedThreadPath`), sáng dần từng node theo voice-over.
    2. `meter-gauge` (`MeterGaugeScene.tsx`): Đồng hồ bán nguyệt / thanh mức độ nguy hiểm / tỷ lệ phần trăm kim quay mượt kiểu Motion Canvas (rất hợp `dark-psych` & `bizarre-fact`).
    3. `spotlight-redact` (`SpotlightRedactScene.tsx`): Trang hồ sơ mật với các dòng văn bản bị bôi đen, thanh đèn quét tới đâu thì mở khóa (un-redact) cụm từ khóa tới đó (cực hợp `weird-mystery` & `internet-lore`).
  - Mở rộng `VisualData` trong `types.ts` tương ứng (`flowSteps?: {title: string; note?: string; cueWord?: string}[]`, `meter?: {label: string; value: number; max?: number; levelText?: string}`, `dossier?: {header?: string; lines: {text: string; redacted?: boolean; cueWord?: string}[]}`).
  - Đăng ký đủ 3 scene mới vào `REGISTRY` trong `SceneStage.tsx` và `inferScene()` trong `timeline.ts`.

- [x] **V2.4 — Nâng cấp `Subtitle.tsx` với 4 Caption Presets theo Mood**
  - Thêm `captionPreset?: 'neon-pop' | 'box-highlight' | 'mystery-glow' | 'comic-slam'` vào `VideoSpec` & `Manifest` (tự suy ra từ `mood` / `stylePack` nếu bỏ trống).
  - Tự động nhấn mạnh (phóng to 1.15x + màu accent) cho các token chứa **con số, dấu `%`, hoặc từ viết hoa nhấn mạnh**.
  - Đảm bảo 100% nằm trong **TikTok Safe Zone** (`top: 1210`, `left: 44`, `right: 135`, đáy chừa ≥ 420px).

---

### EPIC V3 (Ưu tiên #1): Beat-Synced Cuts, Voice-Over Cue Sync & Multi-Layer Sound Design
**Tham khảo:** `video-shotcraft` (Beat-Synced Cuts + Sound Design), `Motion Canvas` (Voice-Over Sync).
**Mục tiêu:** Video cắt cảnh "dính nhịp nhạc", hiệu ứng bên trong cảnh nổ ra đúng từ giọng đọc nhắc tới, và âm thanh có chiều sâu 3 lớp (pre-cut → impact → micro-SFX).

- [x] **V3.1 — Xuất Beat Grid (`*.beats.json`) từ `tools/music/make_loop.py`**
  - Khi `make_loop.py` tạo `packages/video/public/music/<mood>.mp3`, xuất kèm file `packages/video/public/music/<mood>.beats.json`:
    ```json
    {
      "mood": "mystery",
      "bpm": 92,
      "beatSec": 0.65217,
      "barSec": 2.6087,
      "loopDurationSec": 41.739,
      "beats": [0, 0.652, 1.304, ...],
      "downbeats": [0, 2.609, 5.217, ...]
    }
    ```
  - Cập nhật `packages/video/scripts/render.ts` nạp `music/<mood>.beats.json` (nếu tồn tại) nhúng vào `manifest.beatGrid` (tùy chọn, fallback an toàn nếu dùng nhạc ngoài không có `.beats.json`).

- [x] **V3.2 — Beat-Synced Cuts & Voice-Over `cueWord` Sync trong `packages/video/src/timeline.ts`**
  - **Snap-to-Beat:** Khi `manifest.beatGrid` có mặt và `beatSync !== false`, tính điểm cắt giữa các beat/scene (không cắt ngang giữa 1 từ đang đọc): nếu có nhịp nhạc nằm trong cửa sổ **±120ms** quanh ranh giới từ (`word.start`), tự động kéo điểm cắt `scene.from` vào đúng frame nhịp nhạc đó!
  - **Voice-Over `cueWord` Resolution:** Thêm helper `resolveCueFrames(words, items)` trong `timeline.ts`: với mọi item trong `visualData` (`cards[]`, `stat.bars[]`, `messages[]`, `flowSteps[]`, `dossier.lines[]`) có gắn `cueWord`, tự tìm timestamp xuất hiện trong `scene.words[]` → xuất ra mảng `cueFrames: number[]` (relative frame trong scene). Nếu không có `cueWord` thì fallback về stagger đều như cũ.
  - Cập nhật các scene (`EvidenceBoardScene`, `TimelineScene`, `StatRevealScene`, `ChatBubbleScene`, `FlowDiagramScene`, `SpotlightRedactScene`) dùng `cueFrames[i]` để bật từng yếu tố **đúng thời điểm giọng đọc nhắc đến**.

- [x] **V3.3 — Multi-Layer Sound Design (`tools/music/make_sfx.py` + `timeline.ts` + `Short.tsx`)**
  - Mở rộng `tools/music/make_sfx.py` sinh thêm bộ SFX thiết yếu cho motion design hiện đại:
    - `sub-drop` (trầm sâu cho cú lật/twist),
    - `shutter` (tiếng chụp ảnh cho evidence card / dossier),
    - `tick` (micro-click nhẹ cho counter / timeline / meter),
    - `radar-ping` (cho `map-pin`),
    - `paper-slide` (cho `evidence-board` / `spotlight-redact`),
    - `whoosh-soft` (chuyển cảnh mượt nhẹ không quá gắt).
  - Trong `timeline.ts`, nâng cấp lập lịch SFX thành **3 lớp**:
    1. **Pre-cut cue:** nếu recipe/transition có `preCutSfx` (`riser` hoặc `whoosh-soft`), tự đặt sớm **6–10 frames trước điểm chuyển cảnh**.
    2. **Impact cue:** SFX chính đặt đúng frame cắt cảnh (`scene.from`).
    3. **Micro-SFX:** tự động gắn `tick` / `shutter` / `typing` âm lượng nhỏ (`0.35`) tại các `cueFrames` khi từng thẻ/cột/tin nhắn xuất hiện (giới hạn tối đa 3 micro-SFX/scene để không rối tai).

---

### EPIC V4: Hệ Thống Style Packs (`Motion.md`) & 2-Pass Director Pipeline
**Tham khảo:** `OpenMotion` (`Motion.md` & Reference Analysis), `Marketing Videos` (Quy trình Composition → Motion → Sound & Golden Templates).
**Mục tiêu:** Tách biệt phong cách hình ảnh khỏi code bằng file `Motion.md` dễ đọc/chỉnh sửa, nâng chất lượng đạo diễn của AI bằng quy trình 2 bước, và hỗ trợ học style từ video mẫu.

- [x] **V4.1 — Xây dựng Style Packs (`packages/video/styles/*.motion.md`) & Loader**
  - Tạo thư mục `packages/video/styles/` với 4 Style Packs dựng sẵn định dạng Markdown có YAML frontmatter (`--- ... ---`):
    1. `detective-noir.motion.md` — Phù hợp `weird-mystery` (nhịp cắt 1.8–2.4s, ưu tiên `evidence-board`, `spotlight-redact`, `map-pin`, `dutch-tilt`, `mystery-glow`).
    2. `psych-minimal.motion.md` — Phù hợp `dark-psych` (nhịp cắt 1.6–2.2s, ưu tiên `flow-diagram`, `meter-gauge`, `split-compare`, `dolly-in`, `box-highlight`).
    3. `fact-punchy.motion.md` — Phù hợp `bizarre-fact` (nhịp cắt nhanh 1.3–1.9s, ưu tiên `stat-reveal`, `timeline`, `object-spotlight`, `whip-push`, `neon-pop`).
    4. `internet-chaos.motion.md` — Phù hợp `internet-lore` (nhịp cắt cực nhanh 1.2–1.7s, ưu tiên `chat-bubble`, `dialogue-stage`, `mind-blown`, `glitch-cut`, `comic-slam`).
  - Viết parser nhẹ `packages/video/src/styles/loadStylePack.ts` (không cần thêm dependency nặng, parse frontmatter + markdown body) xuất ra `StylePack` cho cả `@viup/brain` và `@viup/video`.

- [x] **V4.2 — Tách 2-Pass Director Pipeline (`packages/brain/src/director.ts` + `write.ts`)**
  - Giữ `write.ts` chịu trách nhiệm **Pass 1 (Copywriter & Hook Architect)** — tập trung tối đa vào nội dung, fact-check, hook 3s, câu ngắn Gen Z, cấu trúc 5 hồi và thẻ `delivery` TTS.
  - Tạo `packages/brain/src/director.ts` chịu trách nhiệm **Pass 2 (Motion & Sound Director)**:
    - Nhận đầu vào: bản nháp lời thoại từ Pass 1 + nội dung `Motion.md` (Style Pack) + bảng tóm tắt `formatRecipesForPrompt()` (30+ Shot Recipes).
    - Gọi `agy` (`tier: 'high'`) để thiết kế chi tiết cho từng beat: chọn `recipe`, điền đầy đủ `visualData` (kèm `cueWord` lấy đúng chữ trong câu thoại), chọn `camera`, `transition`, `sfx`, `pose` sao cho đa dạng, có nhịp leo thang và không lặp recipe liền kề.
  - Đấu nối vào `packages/brain/src/pipeline.ts` (có flag tùy chọn `--single-pass` nếu muốn chạy nhanh 1 bước để test).

- [x] **V4.3 — Bộ Golden Reference Specs (`packages/video/examples/`)**
  - Tạo 2–3 file kịch bản mẫu hoàn chỉnh chuẩn `VideoSpec v3` (VD: `examples/mystery-demo.json`, `examples/psych-demo.json`) sử dụng đa dạng Shot Recipes, 2.5D camera, vector scenes, `cueWord` và `stylePack`.
  - Thêm npm script `npm run stills:demo -w @viup/video` để Hydrogen & creator kiểm chứng nhanh chất lượng hình ảnh sau mỗi lần sửa engine.

- [x] **V4.4 — Tool Phân Tích Video Mẫu Thành `Motion.md` (`packages/brain/src/analyze-ref.ts`)**
  - Cho phép chạy CLI: `npm run analyze-ref -- path/to/reference.mp4 --name my-style`
  - Pipeline gọn nhẹ trên Windows:
    1. Dùng `ffmpeg` (`select='gt(scene,0.32)',showinfo`) phát hiện các mốc cắt cảnh (tính được `avgCutSec`, tổng số cú cắt, nhịp pacing) và trích tối đa 8 keyframe stills ghép thành 1 ảnh `ref-sheet.png`.
    2. Dùng `agy` phân tích nhịp cắt + bảng màu/bố cục từ `ref-sheet.png` (và metadata độ dài/nhịp) → sinh file `packages/video/styles/<name>.motion.md` có thể chỉnh sửa tay và dùng ngay trong Studio.

---

### EPIC V5: Visual QA & Auto-Fix Loop (AI Tự Xem Frame & Tự Sửa)
**Tham khảo:** `GiveMotion` (Agent Self-Correction Loop bằng việc xem frame).
**Mục tiêu:** Đảm bảo không còn lỗi chữ tràn khung, chữ đè nhân vật, cảnh trống trải hay bị nút TikTok che khuất trước khi tốn thời gian render MP4.

- [x] **V5.1 — Thêm chế độ `--safe-zone-guide` vào `packages/video/scripts/render.ts` & `Short.tsx`**
  - Thêm prop optional `showSafeZone?: boolean` vào `Short` (mặc định `false`). Khi render stills với cờ `--safe-zone-guide`, vẽ khung nét đứt mờ đánh dấu vùng cấm TikTok (135px phải, 420px đáy, 120px trên) và gắn số thứ tự cảnh `#01, #02...` ở góc trên trái để AI nhìn `sheet.png` định vị chính xác từng cảnh bị lỗi.

- [x] **V5.2 — Xây dựng Deterministic Layout Pre-Check + AI Visual QA (`packages/brain/src/visual-qa.ts`)**
  - **Bước 1 — Kiểm tra quy tắc nhanh (0ms, không tốn AI):** Kiểm tra `label.length`, số lượng `cards`/`bars`/`messages`, độ dài text trong `VisualData`, kiểm tra lặp `recipe`/`scene` liên tiếp, kiểm tra `cueWord` có khớp thật với `line.text` không.
  - **Bước 2 — AI Frame Inspection:**
    - Chạy `render.ts --stills --safe-zone-guide` để tạo `sheet.png` (bảng lưới các cảnh đã đánh số `#01..#NN`).
    - Gọi `agy` kèm đường dẫn `sheet.png` và danh sách metadata từng cảnh, chấm 5 tiêu chí thị giác (`1–5`):
      1. `safe_zone`: chữ/thẻ/nhân vật có bị lấn vào vùng nút Like/Caption TikTok không?
      2. `overlap`: `LabelBanner`, `StampBadge`, `VisualData`, `HumanCharacter` và `Subtitle` có đè lên nhau không?
      3. `readability`: chữ có quá nhỏ, tràn khung hoặc thiếu tương phản không?
      4. `visual_density`: cảnh có bị trống trơn nhàm chán hoặc quá rối mắt không?
      5. `variety`: bố cục giữa các cảnh liền kề có đủ khác biệt không?
    - Trả về JSON cấu trúc gồm `pass`, `scores`, `findings[]` (chỉ rõ `sceneIndex`, `severity`, `issue`) và `patches[]` (JSON patch cụ thể trên `lines[i].beats[j]`: rút gọn `label`, đổi `recipe`, đổi `camera`, giảm chữ trong `visualData`).
  - **Bước 3 — Auto-Fix Loop (tối đa 2 vòng):** Áp dụng `patches[]` vào `VideoSpec`, re-render stills và kiểm tra lại; nếu đạt chuẩn (hoặc hết 2 vòng) thì trả báo cáo cuối cùng + đường dẫn `sheet.png` mới nhất.
  - *(Xử lý an toàn: nếu môi trường/model `agy` không đọc được ảnh, tự động ghi chú và chạy chế độ heuristic + spec-layout QA mà không crash pipeline).*

- [x] **V5.3 — Tích hợp Visual QA vào Web Studio & CLI**
  - Thêm cờ `--visual-qa` vào `packages/brain/src/make.ts` (hoặc chạy mặc định trước bước render MP4 khi bật trong Settings).
  - Tạo API `POST /api/studio/[id]/visual-qa` (`apps/web/app/api/studio/[id]/visual-qa/route.ts`) chạy bất đồng bộ qua `apps/web/lib/tasks.ts` (`TaskType` mở rộng thêm `'visual-qa'`), lưu kết quả Visual QA & cập nhật `specJson` mới nhất vào SQLite.

---

### EPIC V6: Motion Preview Gallery & Director Controls Trên Web Studio (`apps/web`)
**Tham khảo:** `video-shotcraft` (Motion Previews & Motion Workbench).
**Mục tiêu:** Cho creator làm chủ hoàn toàn Style Pack, Shot Recipes, Beat-Sync và Visual QA trực quan ngay trên Dark Creator Studio.

- [x] **V6.1 — Script Tạo Thư Viện Motion Previews (`packages/video/scripts/build-previews.ts`)**
  - Render sẵn ảnh đại diện (WebP/PNG hoặc clip preview ngắn 1.5s) cho toàn bộ 30+ Shot Recipes từ `sampleVisualData` vào `apps/web/public/previews/recipes/<recipe-id>.png` (kèm manifest `catalog.json`), có cache theo hash để chỉ render lại recipe nào thay đổi.

- [x] **V6.2 — Drawer "Thư Viện Shot Recipes" & Bộ Chọn Style Pack trên `/studio/[id]`**
  - Trên `apps/web/components/StudioEditor.tsx`:
    - Thêm bộ chọn **Style Pack (`Motion.md`)** ở đầu kịch bản (`Detective Noir`, `Psych Minimal`, `Fact Punchy`, `Internet Chaos`) + công tắc **Bật/Tắt Beat-Synced Cuts** + chọn **Caption Preset**.
    - Thay dropdown chọn `scene` thuần chữ ở từng beat bằng nút **"Chọn Shot Recipe"** mở Drawer/Modal **Motion Preview Gallery** (lọc theo nhóm `Hook / Evidence / Data / Explainer / Twist / CTA`, hiển thị preview hình ảnh + mô tả `intent` + `pitfalls` khi chọn).
    - Thêm nút **"Chạy Director AI (Pass 2)"** để AI đạo diễn lại riêng phần hình ảnh/recipe/SFX mà **giữ nguyên lời thoại đã duyệt**.
    - Thêm nút **"Visual QA (AI Xem Frame & Tự Sửa)"** cạnh nút **"Xem trước Storyboard (Stills)"**, hiển thị điểm thị giác từng tiêu chí và danh sách cảnh đã được AI tự chỉnh sửa.

---

## 4. Lộ Trình Thực Thi Khuyên Dùng Cho Hydrogen (3 Milestone)

```mermaid
flowchart LR
    M1["Milestone 1: Nền Tảng Shotcraft<br/>(Epic V1 + V2)"] --> M2["Milestone 2: Nhịp Điệu & Đạo Diễn<br/>(Epic V3 + V4)"]
    M2 --> M3["Milestone 3: Tự Kiểm Định & Studio UI<br/>(Epic V5 + V6)"]
```

1. **Milestone 1 — Chất lượng hình ảnh bứt phá (`Epic V1 + V2`):**
   - Hoàn thiện Primitives + 30 Shot Recipes + `@remotion/transitions` + 2.5D `CameraRig` + `DynamicLighting` + 3 Vector Explainer scenes + 4 Caption Presets.
   - *Kiểm chứng:* Render stills & 1 clip test từ `examples/mystery-demo.json` thấy rõ chiều sâu 2.5D, chuyển cảnh mượt, ánh sáng sống động.
2. **Milestone 2 — Nhịp điệu dính beat & Đạo diễn có bài bản (`Epic V3 + V4`):**
   - Hoàn thiện `*.beats.json` + Snap-to-Beat + `cueWord` sync + 3-layer SFX + 4 Style Packs `Motion.md` + 2-Pass Director (`director.ts`) + `analyze-ref.ts`.
   - *Kiểm chứng:* Render 1 video hoàn chỉnh tiếng Việt từ chủ đề thật, nghe thử độ dính beat & SFX, kiểm tra yếu tố bật lên khớp đúng từ giọng đọc.
3. **Milestone 3 — Vòng lặp tự sửa lỗi & Giao diện Studio (`Epic V5 + V6`):**
   - Hoàn thiện Visual QA Auto-Fix Loop (`visual-qa.ts` + `--safe-zone-guide`) + Previews Gallery + Director Controls trên `/studio/[id]`.
   - *Kiểm chứng:* Cố tình tạo 1 spec có `label` quá dài/tràn khung → chạy Visual QA xác nhận AI phát hiện và tự patch gọn lại, sau đó smoke-test toàn bộ Web Studio.

---

## 5. Quy Ước Code & Giới Hạn Bắt Buộc

1. **100% 2D/2.5D thuần code nhẹ máy:** Tuyệt đối **không cài Three.js / WebGL**; mọi hiệu ứng 2.5D chỉ dùng CSS `perspective`/`transform`, SVG và GSAP Paused Timeline (`tl.progress(...)`) deterministic 100%.
2. **Tương thích ngược `VideoSpec v2`:** Không làm hỏng bất kỳ kịch bản cũ nào đang lưu trong SQLite hoặc `out/specs/`.
3. **Node Type-Stripping (`packages/*` & `worker/*`):** Import nội bộ bắt buộc ghi đuôi `.ts`; **không dùng** `enum`, `namespace`, `parameter properties`.
4. **Không thêm `spawnSync` mới trong `apps/web`:** Mọi tác vụ chạy lâu (`Director Pass 2`, `Visual QA`, `Build Previews`, `Analyze Ref`) phải chạy bất đồng bộ bằng `spawn` và đi qua `apps/web/lib/tasks.ts`.
5. **Không động đến các file giữ nguyên trạng:** `site/`, `.github/workflows/pages.yml`, `docs/audit/`, `packages/publish/src/tiktok.ts`, `packages/publish/src/auth.ts`, `packages/core/src/db.ts`, `queue.ts`, `env.ts`, `secrets/`.
6. **Windows PowerShell 5.1:** Không dùng `&&`; dùng `;` hoặc `if ($LASTEXITCODE -eq 0) { ... }`. Gọi `npx.cmd` đúng helper trong `render.ts`.

---

## 6. Checklist Nghiệm Thu (Bắt Buộc Chạy Trước Khi Bàn Giao)

1. `npm run typecheck` → **0 lỗi** trên toàn bộ 6 workspaces.
2. `npm run build -w @viup/web` → build production Next.js thành công (`exit code 0`), compile đủ route mới (`/api/studio/[id]/visual-qa`, `/api/studio/[id]/direct` nếu có).
3. Kiểm tra không có `spawnSync` mới trong `apps/web`.
4. **Kiểm tra Shot Recipes & Transitions:** `npm run stills:demo -w @viup/video` tạo được `sheet.png` sắc nét, đủ các scene mới (`flow-diagram`, `meter-gauge`, `spotlight-redact`), không vỡ layout trong TikTok Safe-Zone.
5. **Kiểm tra Beat-Sync & Multi-Layer SFX:** chạy `tools/music/make_loop.py` tạo đủ `*.mp3` + `*.beats.json` và `tools/music/make_sfx.py` tạo đủ SFX mới (`sub-drop`, `shutter`, `tick`, `radar-ping`, `paper-slide`, `whoosh-soft`).
6. **Kiểm tra Visual QA Loop:** chạy `visual-qa.ts` trên 1 spec cố tình đặt `label` quá dài → xác nhận phát hiện đúng cảnh lỗi và xuất JSON patch hợp lệ.
7. **Kiểm tra tương thích ngược:** render `--stills` với 1 file `VideoSpec v2` cũ trong `out/specs/` → thành công `exit code 0`.
8. **Smoke-test Web Studio:** kiểm tra HTTP `200` trên `/`, `/ideas`, `/studio/1`, `/videos`, `/settings`, `/api/jobs`; mở Drawer **Shot Recipe Gallery** trên `/studio/1` hiển thị ảnh preview đầy đủ.
