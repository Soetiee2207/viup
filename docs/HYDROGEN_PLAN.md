# Kế Hoạch Cải Tiến Dự Án `viup` — Task Backlog cho Hydrogen

> **Mục tiêu:** Chuyển đổi `viup` từ tool auto-Shorts đa nền tảng (mô hình "Crab vibe" cũ, giọng `edge-tts` robot, hình ảnh emoji tĩnh, gọi Gemini API free tier yếu) thành **TikTok 2D Storytelling Studio** chuyên nghiệp cho ngách **"Những điều lạ & Gen Z tò mò"**, dùng `agy` CLI (`gemini-3.8-flash`), giọng đọc AI tiếng Việt biểu cảm, nhân vật & hoạt cảnh 2D thuần code (nhẹ máy, không 3D), và giao diện làm việc tối ưu cho creator.

---

## 1. Đánh Giá Hiện Trạng Codebase (`viup`)

| Thành phần | Hiện trạng trong repo | Vấn đề cần giải quyết |
|---|---|---|
| **Phạm vi & Nền tảng** | `packages/publish`, `apps/web`, `packages/brain/src/formats.ts` | Ôm đồm YouTube Shorts + Facebook + TikTok; có format `zodiac` (cung hoàng đạo) loãng ngách; gắn cứng thương hiệu "Crab vibe"; có badge `live` & `systemd` timer (Linux) không hợp Windows. *(Lưu ý: repo không có module livestream thật, nhưng cần dọn sạch phần đa nền tảng/trạng thái live dư thừa để tập trung 100% TikTok).* |
| **LLM / Brain** | `packages/brain/src/gemini.ts` | Gọi trực tiếp REST API `gemini-flash-latest` / `gemini-flash-lite-latest` free tier (giới hạn 20 RPD, kịch bản nhạt, hay lỗi JSON). |
| **Nguồn Content** | `packages/brain/src/ideas.ts`, `source.ts` | Chỉ để model lite tự brainstorm xoay vòng + tìm Wikipedia → ý tưởng cũ kỹ, không bắt trend Gen Z / TikTok. |
| **Kịch bản & Hoạt hình 2D** | `packages/video/src/Character.tsx`, `Prop.tsx`, `Scene.tsx` | Nhân vật là 1 ảnh PNG tĩnh (`crab.png`) dán 2 hình tròn làm mắt + 1 ellipse làm miệng; prop là Fluent Emoji dán mắt; chỉ có 6 layout lặp đi lặp lại → nhìn lỗi thời, không giữ chân người xem. |
| **Giọng đọc (TTS)** | `tools/tts/make_voice.py` | Dùng `edge-tts` (`NamMinhNeural` / `HoaiMyNeural`) chỉnh pitch cơ học → nghe đều đều, giọng "chị Google/robot", thiếu cảm xúc kể chuyện. |
| **Giao diện (UI/UX)** | `apps/web/app/` | Giao diện CRUD đơn giản chỉ để xem video cron tạo ra, không có chỗ sửa kịch bản, xem trước storyboard, chọn giọng/nhạc hay kiểm tra safe-zone TikTok. |

---

## 2. Lựa Chọn Công Nghệ & Kiến Trúc Đề Xuất

### 2.1. Video Engine 2D Thuần Code (So sánh các repo yêu cầu)

| Repo / Thư viện | Vai trò trong `viup` mới | Đánh giá (cho 2D nhẹ máy) |
|---|---|---|
| **Remotion** *(Giữ làm core)* | Khung render video React/TS deterministic 1080×1920 đã tích hợp sẵn trong `packages/video`. | Tối ưu nhất vì đã có sẵn pipeline, hot-reload Studio, `stills` preview, dễ gắn SVG Rig + React state. |
| **GSAP** *(Tích hợp mới)* | Dùng **Paused GSAP Timelines** đồng bộ theo `frame` của Remotion (`tl.progress(frame / total)`). | Cho đường cong chuyển động mượt kiểu After Effects (squash & stretch, anticipation, whip-pan, stagger text) mà không phải tự viết toán `Math.sin`. |
| **HyperFrames** *(Tham khảo kiến trúc)* | Học kiến trúc **declarative timeline + HTML/CSS/GSAP scene** của HeyGen HyperFrames (Apache 2.0). | Có thể áp dụng pattern registry scene theo `data-start`/`duration` và sau này cho AI sinh micro-scene HTML/SVG/GSAP riêng từng video. |
| **FFmpeg** *(Tăng cường)* | Hậu kỳ audio/video: chuẩn hóa `-14 LUFS`, nén giọng (compressor/EQ cho giọng dày kiểu podcast/TikTok), ducking nhạc nền, trộn SFX, encode MP4 tối ưu bitrate TikTok. | Nhẹ, chạy native CPU cực nhanh. |
| **Manim** *(Tùy chọn mở rộng)* | Chỉ dùng làm plugin render clip sơ đồ/biểu đồ/toán học 2D (xuất WebM trong suốt) khi cần minh họa số liệu phức tạp. | Không dùng làm engine chính vì nặng cho hoạt hình nhân vật kể chuyện. |
| **Three.js** *(LOẠI BỎ)* | **Không sử dụng.** | Render WebGL/3D trong headless Chrome trên CPU sẽ rất nặng, giật và nóng máy — đi ngược tiêu chí 2D thuần. |

### 2.2. Giọng Đọc Tiếng Việt Tự Nhiên (So sánh các repo TTS)

| Repo | Ưu điểm | Yêu cầu phần cứng | Khuyến nghị |
|---|---|---|---|
| **[VieNeu-TTS](https://github.com/pnnbao97/VieNeu-TTS)** | Tối ưu **chuyên sâu cho tiếng Việt** (Bắc/Trung/Nam + song ngữ Anh-Việt), hỗ trợ **Instant Voice Cloning** và **thẻ cảm xúc inline** (`[cười]`, `[thở dài]`). | **Chạy mượt trên CPU** (ONNX / GGUF / `VieNeu-TTS.cpp`) lẫn GPU CUDA. | **Lựa chọn #1 (Mặc định)** — nhẹ máy, tự nhiên nhất cho tiếng Việt. |
| **[F5-TTS Vietnamese](https://github.com/nguyenthienhy/F5-TTS-Vietnamese)** (`SWivid/F5-TTS`) | Zero-shot voice cloning cực chân thực từ 5–10s audio mẫu, ngữ điệu kể chuyện rất tự nhiên (Flow Matching + DiT). | Khuyên dùng GPU (chậm hơn trên CPU). | **Lựa chọn #2 (Pro / Voice Clone)** — bật khi máy có GPU hoặc muốn clone giọng creator. |
| **[Fish-Speech](https://github.com/fishaudio/fish-speech)** | Chất lượng studio đa ngôn ngữ, kiểm soát sắc thái cao. | Nặng, cần GPU VRAM lớn. | Tùy chọn nâng cao (API/server riêng). |
| **Edge-TTS** *(Giữ làm fallback)* | Miễn phí, nhanh, có sẵn WordBoundary. | Không cần GPU. | Chỉ giữ làm **fallback** khi chạy test nhanh hoặc khi chưa cài model local. |

> [!IMPORTANT]
> Khi dùng **VieNeu-TTS** hoặc **F5-TTS**, cần thêm bước **Word Alignment** (dùng `faster-whisper` / `stable-ts` model `tiny`/`base` chạy CPU) để trích xuất timestamp từng từ cho phụ đề chạy chữ TikTok và lip-sync miệng nhân vật.

### 2.3. Thay Gemini API bằng `agy` CLI

Kiểm tra thực tế bằng `agy models` trên máy hiện tại:
- Model hỗ trợ cao nhất theo giới hạn người dùng:
  - `gemini-3.8-flash-high` → Viết kịch bản, thiết kế storyboard/cảnh, QA phản biện.
  - `gemini-3.8-flash-medium` → Chấm điểm ý tưởng, lọc nội dung, tóm tắt nguồn.
  - `gemini-3.8-flash-low` → Tác vụ nhẹ (đoán từ khóa tìm kiếm, sinh caption/hashtag).
- Cơ chế gọi từ Node.js (`child_process.spawn`):
  ```bash
  agy -p "<prompt>" --model gemini-3.8-flash-high --output-format json --json-schema <path/to/schema.json> --disable-slash-commands --print-timeout 180s
  ```
- **Lưu ý kỹ thuật trên Windows:** Command line Windows bị giới hạn độ dài (~32KB). Khi prompt kèm văn bản nguồn Wikipedia/Reddit dài, cần truyền prompt qua **stdin** (hoặc file tạm) thay vì nhồi thẳng vào tham số `-p`.

---

## 3. Kế Hoạch Chi Tiết Các Tasks Cho Hydrogen

> Các Epic được sắp xếp theo thứ tự phụ thuộc. Hydrogen nên hoàn thành và verify từng Epic (`npm run typecheck`, chạy thử CLI / stills) trước khi sang Epic tiếp theo.

---

### EPIC 1: Dọn Dẹp Dự Án & Định Hướng 100% TikTok Gen Z
**Mục tiêu:** Cắt bỏ phần dư thừa (YouTube, Facebook, `zodiac`, trạng thái live/systemd Linux), tái cấu trúc config cho thương hiệu & ngách TikTok mới.

- [x] **Task 1.1 — Dọn dẹp nền tảng ngoài TikTok, phần "live" & bỏ tự chạy nền (cron/systemd)**
  - Xóa hoặc vô hiệu hóa hoàn toàn luồng YouTube & Facebook trong `packages/publish/` (`youtube.ts`, upload YouTube trong `drafts.ts`, `stats.ts`), `packages/brain/src/captions.ts`, `apps/web/lib/auth.ts`, `apps/web/app/page.tsx`.
  - Xóa format `zodiac` khỏi `packages/brain/src/formats.ts` và `ideas.ts`; xóa các badge/trạng thái `live` và phần hiển thị lịch hẹn giờ `systemd` trong `apps/web/app/layout.tsx`.
  - Vô hiệu hóa `daily:install` / `systemd` timer; chuyển toàn bộ luồng sang **chạy chủ động theo yêu cầu (on-demand) từ Web Studio** (sẽ làm lại phần hẹn giờ tự động ở phase sau khi luồng Studio đã ổn định).
- [x] **Task 1.2 — Định nghĩa hệ thống Content Pillars cho Gen Z ("Những điều lạ")**
  - Tạo lại `packages/brain/src/formats.ts` với 4 trụ cột nội dung rõ ràng cho TikTok Gen Z:
    1. `weird-mystery`: Bí ẩn đời thực, hiện tượng lạ, Glitch in the Matrix, địa điểm kỳ dị trên Google Maps.
    2. `dark-psych`: Tâm lý học thú vị / não bộ kỳ lạ / suy nghĩ 3h sáng / hiệu ứng tâm lý Gen Z hay gặp.
    3. `bizarre-fact`: Sự thật khoa học & lịch sử nghe như bịa (nhưng có thật 100%).
    4. `internet-lore`: Chuyện lạ trên mạng, thí nghiệm điên rồ, luật lệ kỳ quặc trên thế giới.
  - Cấu hình `channel` trong DB (`packages/core/src/schema.ts`) linh hoạt (tên kênh, phong cách xưng hô, màu thương hiệu) thay vì hardcode "Crab vibe".

---

### EPIC 2: Thay Thế Gemini API Bằng `agy` CLI (`gemini-3.8-flash`)
**Mục tiêu:** Loại bỏ hoàn toàn `GEMINI_API_KEY` và HTTP fetch tới `generativelanguage.googleapis.com`; câu thẳng vào `agy` CLI local.

- [x] **Task 2.1 — Xây dựng `packages/brain/src/agy.ts` (Adapter gọi `agy` CLI)**
  - Viết hàm `generateJson<T>(db, req)` mới gọi `agy` qua `child_process.spawn` (không dùng `shell: true` để tránh lỗi escape ký tự tiếng Việt trên Windows).
  - Ghi `req.schema` ra file JSON tạm trong `os.tmpdir()` và truyền qua `--json-schema <file>` + `--output-format json` + `--disable-slash-commands`.
  - Xử lý prompt dài trên Windows (truyền qua `stdin` hoặc verify cách `agy -p` nhận input lớn) + parse output JSON an toàn (extract JSON block nếu CLI có log phụ).
  - Hỗ trợ 3 tier model cấu hình qua `.env` / Settings UI (trần tối đa là `gemini-3.8-flash-high`):
    - `AGY_MODEL_HIGH=gemini-3.8-flash-high`
    - `AGY_MODEL_MEDIUM=gemini-3.8-flash-medium`
    - `AGY_MODEL_LOW=gemini-3.8-flash-low`
  - Thêm cơ chế timeout, retry có kiểm soát, và ghi log thời gian/trạng thái vào bảng `api_calls` (đổi `service = 'agy'`).
- [x] **Task 2.2 — Migrate toàn bộ `packages/brain` sang `agy.ts`**
  - Thay import `gemini.ts` trong `write.ts`, `qa.ts`, `ideas.ts`, `source.ts`, `captions.ts`, `make.ts`.
  - Xóa `packages/brain/src/gemini.ts` và biến `GEMINI_API_KEY` không còn cần thiết.
  - Viết script test nhanh `npm run test:agy` để verify structured JSON output tiếng Việt với `gemini-3.8-flash-medium` và `gemini-3.8-flash-high`.

---

### EPIC 3: Hệ Thống Tìm Kiếm Content Viral Cho Gen Z
**Mục tiêu:** Giải quyết bài toán *"làm sao tìm được content tốt"* bằng nguồn dữ liệu thật thay vì để AI tự nghĩ suông.

- [x] **Task 3.1 — Xây dựng Multi-Source Trend & Weird Content Crawler (`packages/brain/src/trends.ts`)**
  - **Reddit RSS/Feed Fetcher:** Lấy bài hot/top trong tuần (dùng endpoint `.rss` công khai để tránh lỗi 403 JSON) từ các subreddit vàng: `r/todayilearned`, `r/Damnthatsinteresting`, `r/UnresolvedMysteries`, `r/HighStrangeness`, `r/Glitch_in_the_Matrix`, `r/psychology`.
  - **Google Trends VN RSS:** Fetch `https://trends.google.com/trending/rss?geo=VN` để nắm từ khóa Gen Z Việt Nam đang tìm kiếm.
  - **Wikipedia Unusual Articles:** Hỗ trợ lấy ngẫu nhiên / theo mục từ danh sách bài viết kỳ lạ trên Wikipedia (`vi` + `en`) làm kho evergreen.
- [x] **Task 3.2 — Bộ lọc & Chấm điểm "Viral Hook" bằng `gemini-3.8-flash-medium`**
  - Nâng cấp `packages/brain/src/ideas.ts`: lấy raw topics từ `trends.ts` → Việt hóa, biến thành 3–5 góc khai thác (angles) cực cuốn cho Gen Z.
  - Chấm điểm theo tiêu chí TikTok: `curiosity_gap` (độ gây tò mò 3s đầu), `visual_potential` (dễ minh họa 2D không?), `debate_trigger` (có kích thích comment tranh luận không?), `safety`.
  - Chống trùng lặp bằng fingerprint + cosine/token similarity.
- [x] **Task 3.3 — Luồng "Đưa chủ đề / Link bất kỳ → Ra kịch bản"**
  - Cho phép người dùng nhập 1 từ khóa, 1 câu hỏi lạ, hoặc dán 1 link bài viết/Reddit/Wikipedia → hệ thống tự scrape nội dung nguồn + tìm thêm Wikipedia đối chiếu rồi đề xuất 3 hướng kịch bản trước khi viết.

---

### EPIC 4: Nâng Cấp Kịch Bản Kể Chuyện & Đạo Diễn Cảnh (Storytelling Director)
**Mục tiêu:** Kịch bản có nhịp điệu TikTok giữ chân người xem (retention), dẫn dắt mạch lạc, chi tiết hình ảnh phong phú thay vì liệt kê câu khô khan.

- [x] **Task 4.1 — Thiết kế lại `VideoSpec v2` (`packages/video/src/types.ts`)**
  - Mở rộng schema kịch bản để LLM đóng vai **Biên kịch + Đạo diễn hình ảnh**:
    - `mood`: `'mystery' | 'curious' | 'eerie' | 'funny' | 'mindblown'` (quyết định bảng màu nền + nhạc nền).
    - `lines[]`: thêm `delivery` (cách đọc/cảm xúc cho TTS như `[thì thầm]`, `[hào hứng]`, `[nghiêm túc]`, `[cười]`), `pose` của nhân vật (`idle`, `point`, `think`, `shock`, `shrug`, `whisper`, `mindblown`, `hold-prop`), `camera` (`wide`, `closeup`, `pan-left`, `pan-right`, `zoom-punch`, `shake`).
    - `beats[]`: mở rộng từ 6 layout lên **12 Scene Archetypes** (chi tiết ở Epic 5) kèm `visualData` (ví dụ: dữ liệu thẻ chat, mốc timeline, con số thống kê, nút trên bảng điều tra, tọa độ bản đồ).
    - `sfx`: cho phép chỉ định SFX theo beat (`vine-boom`, `whoosh`, `pop`, `riser`, `glitch`, `typing`, `ding`, `record-scratch`).
- [x] **Task 4.2 — Viết lại Prompt Biên Kịch & QA (`write.ts`, `qa.ts`)**
  - Áp dụng cấu trúc giữ chân TikTok 45–65 giây:
    1. **0–3s Scroll-Stopper Hook:** Câu mở đầu đánh thẳng vào nghịch lý / cảnh báo / câu hỏi gãi đúng chỗ ngứa (tuyệt đối không chào hỏi).
    2. **3–15s Setup & Visual Metaphor:** Dẫn dắt nhanh bằng nhân vật 2D + ví dụ gần gũi Gen Z.
    3. **15–35s Escalation (Leo thang):** Mỗi 2–3 giây đổi góc máy / đổi visual beat (bảng chứng cứ, so sánh, số liệu, tin nhắn).
    4. **35–50s Plot Twist / "Cú lật":** Chi tiết gây sốc nhất hoặc lời giải thích bất ngờ.
    5. **50–60s Comment-Bait CTA:** Câu hỏi mở kích thích bình luận tranh luận (thay vì "nhớ follow kênh nhé").
  - Nâng cấp `qa.ts` chấm thêm tiêu chí `visual_variety` (không lặp cảnh) và `pacing` (nhịp câu ngắn, dễ nghe, giàu khẩu ngữ Gen Z tự nhiên).

---

### EPIC 5: Engine Nhân Vật 2D Thuần Code & Hệ Thống Hoạt Cảnh Hiện Đại (Remotion + GSAP + SVG)
**Mục tiêu:** Thay hoàn toàn nhân vật PNG cũ & emoji dán mắt bằng **nhân vật 2D SVG có khớp cử động (rigged)** + **12 loại cảnh kể chuyện** chạy mượt bằng Remotion + GSAP (100% 2D, nhẹ máy).

- [x] **Task 5.1 — Tích hợp GSAP (Paused Frame-Synced Timelines) vào `packages/video`**
  - Cài đặt `gsap` vào `packages/video`.
  - Tạo hook `useGsapTimeline(buildFn, durationInFrames)` đồng bộ `tl.progress(frame / durationInFrames)` 100% deterministic với Remotion (không chạy `requestAnimationFrame`).
  - Tham khảo pattern của **HyperFrames**: chuẩn hóa hệ thống easing & motion presets (elastic pop, whip-slide, kinetic reveal, smooth camera drift).
- [x] **Task 5.2 — Xây dựng Nhân Vật Người 2D Cách Điệu Có Khớp Thuần Code (`packages/video/src/rig/`)**
  - Thiết kế **Nhân vật người 2D cách điệu (Stylized 2D Human Host)** phong cách Gen Z hiện đại (flat-vector đường nét sắc sảo kiểu Brew / Oversimplified / Kurzgesagt, mặc hoodie/áo khoác tối giản, tùy biến màu tóc/áo/phụ kiện qua props):
    - **Cấu trúc phân lớp SVG có khớp (Articulated Rig):**
      - `Torso & Hoodie` (nhún nhẹ theo nhịp thở/nói)
      - `Head & Hair` (nghiêng đầu, gật, lắc, tóc rung nhẹ theo quán tính)
      - `Face` (mắt có con ngươi liếc nhìn về phía prop/camera, chớp mắt tự nhiên, 6 kiểu lông mày, 7 biểu cảm mắt: thường, ngạc nhiên, nghi ngờ, lườm, X-eyes, lấp lánh, nhắm mắt)
      - `Mouth` (6 hình miệng viseme đồng bộ biên độ giọng nói + cảm xúc)
      - `LeftArm / RightArm & Hands` (khớp vai + khuỷu tay + bàn tay đổi hình theo `pose`: chỉ tay lên bảng, chống cằm suy nghĩ, ôm đầu sốc, nhún vai, khoanh tay nghi ngờ, cầm kính lúp/điện thoại/vật thể).
    - **Hiệu ứng biểu cảm anime/comic 2D:** giọt mồ hôi, dấu `?`, dấu `!`, tia sét, kính lúp, mũ thám tử, hào quang.
  - Xây dựng **Procedural 2D Human Side Characters** (nhân vật phụ dạng silhouette / nhân vật người tối giản khác màu áo-tóc cho các cảnh đối thoại, giả lập tình huống đời thực, tâm lý học).
- [x] **Task 5.3 — Xây dựng Thư Viện 12 Hoạt Cảnh Kể Chuyện (`packages/video/src/scenes/`)**
  - Thay thế `Scene.tsx` cũ bằng bộ scene giàu tính kể chuyện:
    1. `HookSlamScene`: Chữ kinetic to + glitch/zoom-punch + nhân vật xuất hiện gây chú ý 3s đầu.
    2. `NarratorStageScene`: Nhân vật đứng/ngồi dẫn chuyện trên sân khấu 2D có chiều sâu (ánh đèn spotlight, nền parallax).
    3. `EvidenceBoardScene`: Bảng ghim điều tra (corkboard/dark-board) với các thẻ ảnh/chữ và dây chỉ đỏ tự vẽ nối các manh mối (`stroke-dashoffset`).
    4. `MapPinScene`: Bản đồ 2D vector tối giản + radar ping + zoom vào vị trí/tọa độ bí ẩn.
    5. `TimelineScene`: Trục thời gian trượt ngang/dọc làm nổi bật các mốc năm/sự kiện.
    6. `StatRevealScene`: Số liệu chạy tăng dần (counter), biểu đồ cột/tỷ lệ so sánh phong cách Manim nhưng thuần SVG+GSAP.
    7. `SplitCompareScene`: Chia đôi màn hình chéo (Trước/Sau, Kỳ vọng/Thực tế, A vs B).
    8. `ChatBubbleScene`: Bong bóng tin nhắn / bài đăng Reddit / bình luận TikTok bật lên kèm tiếng gõ phím.
    9. `DialogueStageScene`: 2 nhân vật 2D đối thoại, camera tự zoom/nghiêng và làm mờ nhẹ người đang nghe.
    10. `ObjectSpotlightScene`: Vật thể/biểu tượng phóng to giữa màn hình kèm vòng hào quang, chú thích mũi tên vẽ tay.
    11. `MindBlownScene`: Speed-lines kiểu comic + zoom cận mặt + rung màn hình nhẹ cho cú twist.
    12. `DebateCtaScene`: Kết video với câu hỏi tranh luận nổi bật + chỉ xuống khu vực bình luận TikTok.
- [x] **Task 5.4 — Nâng cấp Phụ Đề TikTok & Nền 2D + Kho SFX**
  - Nâng cấp `Subtitle.tsx`: phụ đề động kiểu TikTok viral (pop từng cụm 2–4 từ, highlight màu neon/vàng từ đang đọc, từ khóa quan trọng phóng to, tự động đặt trong **TikTok Safe Zone** không bị che bởi nút tim/comment/caption).
  - Nâng cấp `Background.tsx`: thêm texture halftone / film grain nhẹ, lưới tọa độ động, ánh sáng vignette theo `mood` (`mystery`, `dark-psych`, `bizarre-fact`).
  - Mở rộng `tools/music/make_sfx.py` & `make_loop.py` (hoặc hỗ trợ nạp kho SFX/BGM royalty-free local trong `assets/audio/`): thêm `vine-boom`, `riser`, `glitch`, `typing`, `record-scratch`, `whoosh`, nhạc nền dark ambient / lo-fi mystery.

---

### EPIC 6: Nâng Cấp Lồng Tiếng (Expressive Vietnamese TTS + Audio Mastering)
**Mục tiêu:** Loại bỏ chất giọng robot của `edge-tts`, tạo giọng kể chuyện tiếng Việt cuốn hút, tự nhiên, có cảm xúc, và khớp từng từ với phụ đề.

- [x] **Task 6.1 — Tích hợp VieNeu-TTS + F5-TTS Vietnamese tận dụng GPU NVIDIA (`tools/tts/`)**
  - Tạo kiến trúc plugin TTS trong `tools/tts/` tự động nhận diện CUDA (GPU NVIDIA) và fallback về CPU khi cần:
    - `engines/vieneu.py` *(Mặc định — nhanh & giàu biểu cảm)*: tích hợp `pnnbao97/VieNeu-TTS` chạy CUDA, hỗ trợ preset giọng Bắc/Nam/Trầm/Trẻ và thẻ cảm xúc inline (`[cười]`, `[thở dài]`, v.v.).
    - `engines/f5_vn.py` *(Chế độ Voice Clone Studio)*: tích hợp `F5-TTS-Vietnamese` chạy CUDA để clone giọng tự nhiên từ file mẫu 5–10 giây trong `assets/voices/` (rất phù hợp tạo giọng đặc trưng riêng cho kênh TikTok).
    - `engines/edge.py`: giữ `edge-tts` làm chế độ draft nhanh.
  - Chuẩn hóa CLI `make_voice.py --engine vieneu|f5|edge --voice <id> --ref-audio <path> --device cuda|cpu`.
- [x] **Task 6.2 — Forced Word Alignment trên GPU (`tools/tts/align.py`)**
  - Dùng `faster-whisper` / `stable-ts` (chạy CUDA cực nhanh chỉ ~1–2s/video) để lấy timestamp từng từ chính xác cho VieNeu-TTS & F5-TTS, map vào `manifest.json` (`lines[].words[]`).
  - Tính `envelope` RMS mượt hơn (phân mức mở miệng `closed | small | medium | wide`) để lip-sync nhân vật người 2D tự nhiên.
- [x] **Task 6.3 — Audio Mastering & Hardware Encode FFmpeg**
  - Hậu kỳ audio: cắt khoảng lặng thừa (`silenceremove` nhẹ, gap ~0.12–0.18s cho nhịp TikTok nhanh gọn), thêm EQ ấm giọng + Compressor nhẹ + `loudnorm` `-14 LUFS`.
  - Hỗ trợ tùy chọn `h264_nvenc` (tận dụng GPU NVIDIA encode MP4 siêu nhanh, tự fallback `libx264` nếu lỗi) trong bước xuất video.

---

### EPIC 7: Thiết Kế Lại Giao Diện Trang Làm Việc (TikTok Creator Studio UI/UX)
**Mục tiêu:** Code lại toàn bộ `apps/web` thành một **Studio làm video TikTok** hiện đại, trực quan, thao tác nhanh, dễ kiểm soát từng bước trước khi xuất video.

- [x] **Task 7.1 — Nâng cấp Design System & Layout Studio (`apps/web`)**
  - Tích hợp **Tailwind CSS v4** + bộ icon (`lucide-react`), thiết kế giao diện **Dark Creator Studio** (sidebar điều hướng gọn gàng, tối ưu cho màn hình desktop, bỏ cảm giác trang admin thô cũ).
  - Bố cục điều hướng mới gồm 5 khu vực rõ ràng:
    1. **Dashboard / Studio** (tổng quan tiến độ, nút tạo nhanh video mới).
    2. **Radar Ý Tưởng** (nguồn trend Reddit / Google Trends / Wiki + nhập chủ đề tay).
    3. **Trạm Kịch Bản & Storyboard** (workspace chính để biên tập video).
    4. **Thư Viện Video & Đăng TikTok** (quản lý video đã render, preview khung điện thoại, đẩy nháp TikTok).
    5. **Cài Đặt Studio** (chọn model `agy`, engine TTS, giọng mẫu, kết nối TikTok OAuth).
- [x] **Task 7.2 — Trang Radar Ý Tưởng (`/ideas`)**
  - Card hiển thị ý tưởng kèm tag Pillar (`Bí ẩn`, `Tâm lý`, `Sự thật lạ`, `Internet Lore`), nguồn gốc, điểm Viral Hook.
  - Nút **"Quét Trend Mới"** (gọi `trends.ts`), ô **"Tạo từ chủ đề / Link của bạn"**, và nút **"Lên Kịch Bản →"** chuyển thẳng sang Studio.
- [x] **Task 7.3 — Trạm Kịch Bản & Storyboard Tương Tác (`/studio/[id]`)**
  - Giao diện chia 2 cột:
    - **Cột trái (Script & Scene Editor):** Sửa Hook, tiêu đề, mood, từng câu thoại (chọn `pose`, `emotion`, `scene archetype`, `sfx`, thêm/bớt beat), nút **"AI viết lại câu này"** / **"Chạy QA kiểm tra"**.
    - **Cột phải (Live Preview & Controls):**
      - Chọn Engine TTS + Giọng đọc + Nhạc nền + nút **"Nghe thử giọng"**.
      - Nút **"Xem trước Storyboard (Stills)"** → gọi `render.ts --stills` hiển thị strip ảnh từng cảnh ngay trên web để duyệt hình trước khi render MP4.
      - Nút **"Render Video MP4"** với thanh tiến độ realtime (SSE / polling: TTS → Align → Render → Master).
- [x] **Task 7.4 — Khung Preview 9:16 Có Lớp Phủ TikTok Safe-Zone (`/videos`)**
  - Video player khung điện thoại 9:16 có công tắc **Bật/Tắt TikTok Safe-Zone Overlay** (mô phỏng vị trí nút Like/Comment/Share bên phải và Caption ở đáy của app TikTok để kiểm tra không bị che chữ/nhân vật).
  - Copy nhanh Caption + Hashtag TikTok, nút **Đẩy Nháp TikTok**, tải MP4, hoặc quay lại sửa kịch bản & render lại.
- [x] **Task 7.5 — Trang Cài Đặt & Kiểm Tra Hệ Thống (`/settings`)**
  - Chọn model `agy` CLI mặc định (hiển thị danh sách cho phép tới `gemini-3.8-flash-high`), nút **"Test agy CLI"**.
  - Chọn TTS Engine (`VieNeu-TTS`, `F5-TTS`, `Edge-TTS`), tải lên file audio mẫu `.wav` để clone giọng, test đọc 1 câu mẫu.
  - Quản lý kết nối TikTok OAuth & cấu hình nhân vật mặc định (màu sắc, tên kênh).

---

## 4. Lộ Trình Thực Thi Khuyên Dùng Cho Hydrogen

```mermaid
flowchart LR
    E1["Epic 1: Dọn dẹp & TikTok Pillars"] --> E2["Epic 2: Thay Gemini API bằng agy CLI"]
    E2 --> E3["Epic 3: Trend & Content Finder"]
    E2 --> E4["Epic 4: Kịch bản VideoSpec v2"]
    E4 --> E5["Epic 5: Engine 2D SVG Rig + GSAP + 12 Scenes"]
    E4 --> E6["Epic 6: VieNeu-TTS / F5-TTS + Alignment"]
    E3 --> E7["Epic 7: Redesign Studio UI/UX"]
    E5 --> E7
    E6 --> E7
```

### Thứ tự bàn giao khuyến nghị (4 Milestone):
1. **Milestone 1 (Nền tảng — Epic 1 + 2):** Sạch codebase TikTok-only, gọi `agy` CLI (`gemini-3.8-flash`) chạy ổn định trên Windows.
2. **Milestone 2 (Nội dung & Giọng nói — Epic 3 + 6):** Tìm được content Gen Z thật từ Reddit/Trends + tạo giọng tiếng Việt tự nhiên bằng VieNeu-TTS + alignment chuẩn.
3. **Milestone 3 (Hình ảnh 2D bứt phá — Epic 4 + 5):** Kịch bản VideoSpec v2 + Nhân vật SVG Rig có khớp + GSAP + 12 hoạt cảnh kể chuyện + phụ đề TikTok safe-zone (kiểm chứng bằng `stills` trước khi render full).
4. **Milestone 4 (Trải nghiệm người dùng — Epic 7):** Hoàn thiện giao diện TikTok Creator Studio để tạo–duyệt–render–đẩy nháp mượt mà trên 1 màn hình.

---

## 5. Quyết Định Đã Chốt (Handoff Spec cho Hydrogen)

| Hạng mục | Quyết định đã chốt |
|---|---|
| **Nhân vật chính** | **Nhân vật người 2D cách điệu** thuần code SVG Rig (có khớp đầu, mắt/con ngươi, miệng viseme, tay/vai, nhiều pose & biểu cảm, tuyệt đối không render 3D). |
| **Phần cứng & TTS** | **Có GPU NVIDIA** → Bật CUDA mặc định cho **VieNeu-TTS** (chính) + **F5-TTS Vietnamese** (Voice Cloning) + **`faster-whisper` CUDA** (word alignment) + **`h264_nvenc`** (FFmpeg encode nhanh, fallback `libx264`). |
| **Luồng vận hành** | **100% chủ động trên Web Studio trước** (chọn trend/chủ đề → biên tập kịch bản → xem stills storyboard → test giọng → bấm render → kiểm tra TikTok safe-zone → đẩy nháp). Tạm bỏ hẹn giờ tự chạy nền (`systemd`/cron), sẽ làm lại ở phase tự động hóa sau khi luồng Studio chạy mượt. |
| **LLM Backend** | Bỏ hoàn toàn Gemini API → gọi trực tiếp **`agy` CLI** với trần tối đa là **`gemini-3.8-flash-high`** (kèm `medium`/`low` cho tác vụ nhẹ). |
| **Nền tảng & Ngách** | **100% TikTok** (bỏ YouTube, Facebook, `zodiac`, trạng thái `live`), tập trung 4 pillar Gen Z: `weird-mystery`, `dark-psych`, `bizarre-fact`, `internet-lore`. |

---

## 6. Kế Hoạch Clean Code & Phân Loại File (Xóa / Không Động Đến / Tái Cấu Trúc)

> **Nguyên tắc cho Hydrogen:** Không giữ dead code, không comment-out để đó. Trước khi bắt đầu tính năng mới, dọn sạch các file lỗi thời và tuyệt đối không đụng vào các thư mục hạ tầng/audit cần bảo toàn.

### 6.1. Danh sách XÓA ĐI (Delete)

| File / Thư mục | Lý do xóa |
|---|---|
| `packages/brain/src/gemini.ts` | Bỏ hoàn toàn gọi Gemini REST API & `GEMINI_API_KEY`; thay bằng `packages/brain/src/agy.ts`. |
| `packages/publish/src/youtube.ts` | Bỏ nền tảng YouTube, tập trung 100% TikTok. |
| `worker/src/install-timer.ts` | Script `systemctl --user` chỉ chạy trên Linux; giai đoạn này làm chủ động trên Web Studio trên Windows. |
| `apps/web/scripts/install-app.ts` | Script cài `.desktop` / `systemd` chỉ dành cho Linux (`omarchy-launch-webapp`), không dùng trên Windows. |
| `packages/video/public/character/crab.png` | Mascot cua PNG cũ, thay bằng nhân vật người 2D cách điệu thuần SVG Rig. |
| `packages/video/script.txt` | Định dạng kịch bản `.txt` đời cũ (legacy), không còn dùng khi đã có `VideoSpec v2` JSON. |
| `tools/cut_bg.py` | Tool xóa nền ảnh vẽ từ Gemini app (không cần nữa vì nhân vật vẽ 100% bằng SVG code). |
| `docs/GEMINI_PROMPTS.md` | Prompt vẽ chú cua bằng Gemini app cũ, không còn phù hợp. |
| **Scripts trong `package.json` gốc** | Xóa các script chết: `yt:auth`, `yt:upload`, `daily:install`, `daily:uninstall`, `app:install`, `app:uninstall`. |

### 6.2. Danh sách KHÔNG ĐỘNG ĐẾN / GIỮ NGUYÊN (Do Not Touch)

| File / Thư mục | Lý do phải giữ nguyên |
|---|---|
| `site/` (đặc biệt `site/tiktokRXu9H9xuIJVQetZrVyC6BBj8HxZTOEDT.txt`, `privacy.md`, `terms.md`) | Dùng để xác minh tên miền & phục vụ **TikTok Developer Audit** trên GitHub Pages. |
| `.github/workflows/pages.yml` | Pipeline deploy `site/` lên GitHub Pages cho TikTok Audit. |
| `docs/audit/` | Bộ tài liệu/ảnh nộp kiểm duyệt app TikTok. |
| `packages/publish/src/tiktok.ts` & `packages/publish/src/auth.ts` | Luồng OAuth + đẩy nháp TikTok đã hoạt động; chỉ gọi lại, không phá vỡ token/OAuth flow. |
| `packages/core/src/db.ts`, `queue.ts`, `env.ts` | Hạ tầng SQLite (libsql + Drizzle), hàng đợi job và load `.env` đang ổn định. |
| `secrets/`, `data/`, `videos/` (gitignored) | Dữ liệu local, token OAuth TikTok, DB và video đã xuất của người dùng. |
| `docs/PLAN.md`, `docs/SETUP_APIS.md` | Giữ làm lịch sử dự án & hướng dẫn setup TikTok API (chỉ cập nhật thêm nếu cần, không xóa). |

### 6.3. Danh sách TÁI CẤU TRÚC & CLEAN CODE (Refactor)

| Khu vực | Việc cần làm sạch & chuẩn hóa |
|---|---|
| `packages/publish/src/index.ts`, `cli.ts`, `drafts.ts`, `stats.ts` | Gỡ toàn bộ import/branch `youtube` & `facebook`; giữ gọn TikTok-only. |
| `packages/brain/src/` | Gỡ mọi từ khóa hardcode `"Crab vibe"`, `"Cua"`, `zodiac`, `"YouTube Shorts"`, `GEMINI_API_KEY`; tách rõ trách nhiệm từng module (`agy.ts`, `trends.ts`, `formats.ts`, `write.ts`, `qa.ts`, `ideas.ts`, `captions.ts`). |
| `packages/video/src/` | Xóa `Character.tsx` (PNG cua) & `Prop.tsx` (emoji dán mắt) cũ sau khi chuyển xong sang `rig/` (nhân vật người 2D SVG) và `scenes/` (12 hoạt cảnh); bỏ luôn `parse_script` đọc `.txt` cũ trong `tools/tts/make_voice.py`. |
| `apps/web/` | Xóa `app/globals.css` cũ & các trang CRUD cũ (`app/page.tsx`, `app/ui.tsx`, `app/ideas/`, `app/settings/`, `app/stats/`, `app/logs/`) khi dựng lại giao diện TikTok Creator Studio bằng Tailwind CSS v4 + component tách gọn trong `components/`. |
| `worker/src/daily.ts` | Chuyển từ cron chạy ngầm thành module helper chạy job on-demand (được gọi từ Web Studio API/Server Actions), giữ `handlers.ts` gọn gàng. |
| `README.md` & `CLAUDE.md` | Cập nhật lại ở cuối Milestone 4 cho khớp 100% kiến trúc mới (bỏ hướng dẫn Linux systemd, Gemini API, Crab vibe). |

### 6.4. Quy Tắc Clean Code Bắt Buộc Cho Hydrogen
1. **Quy ước TypeScript của repo:** Node chạy TS trực tiếp (type stripping) — luôn ghi đuôi `.ts` cho import nội bộ trong `packages/*` và `worker/*`; không dùng `enum`, `namespace`, `parameter properties`.
2. **Không để dead code / unused exports:** Sau mỗi Epic, rà soát và xóa bỏ biến/hàm/file không còn được import; không để code cũ bị comment-out.
3. **Tách file nhỏ, đúng trách nhiệm:** Mỗi scene trong `packages/video/src/scenes/` là 1 file riêng (< 200 dòng); mỗi TTS engine trong `tools/tts/engines/` là 1 file riêng; UI chia nhỏ component thay vì dồn vào 1 file `page.tsx`.
4. **Cổng kiểm tra sau mỗi Epic (Verification Gate):**
   - Chạy `npm run typecheck` phải pass **0 lỗi** trên toàn bộ workspace.
   - Grep kiểm tra không còn sót `generativelanguage.googleapis.com`, `GEMINI_API_KEY`, `Crab vibe`, `zodiac`, `youtube` ở các module đã migrate.
   - Với `packages/video`: luôn chạy `npm run stills -w @viup/video` và kiểm tra trực quan `sheet.png` trước khi render MP4.
