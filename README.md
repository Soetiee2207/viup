# viup

> Studio sản xuất video ngắn TikTok 9:16 hoạt hình **2D thuần code** (nhân vật người 2D cách điệu SVG Rig + GSAP/Remotion) tiếng Việt cho ngách Gen Z: **Bí ẩn & Điều lạ · Tâm lý học đen · Sự thật khó tin · Lore & Trend Internet**.

## Kiến trúc hiện tại

1. **Radar Ý Tưởng (`/ideas`)**: Quét trend thật từ Reddit (`Arctic Shift`), Google Trends VN RSS, Google News VN RSS, Wikipedia Unusual, hoặc nhập chủ đề / dán link bất kỳ để AI tách 3 góc kịch bản.
2. **Biên kịch VideoSpec v2 (`@viup/brain`)**: Gọi trực tiếp **`agy` CLI** (mặc định `gemini-4-hydrogen-medium`, không cần Gemini REST API Key) với vòng QA tự kiểm duyệt.
3. **Lồng tiếng GPU CUDA (`tools/tts/`)**: **VieNeu-TTS** (mặc định, preset + emotion inline) và **F5-TTS Vietnamese** (Voice Cloning từ mẫu `.wav`/`.mp3`), word alignment bằng `faster-whisper` CUDA, mastering `-14 LUFS`, fallback `edge-tts`.
4. **Engine 2D thuần code (`@viup/video`)**: Nhân vật người 2D SVG Rig có khớp + lip-sync + 12 hoạt cảnh kể chuyện (`hook-slam`, `evidence-board`, `map-pin`, `timeline`, `stat-reveal`, `split-compare`, `chat-bubble`, `dialogue-stage`, `object-spotlight`, `mind-blown`, `debate-cta`, `narrator-stage`), phụ đề pop theo từng từ trong **TikTok Safe-Zone**, encode **NVIDIA `h264_nvenc`** (`libx264` fallback).
5. **Dark TikTok Creator Studio (`apps/web`)**: Next.js 16 + Tailwind CSS v4 trên `http://127.0.0.1:3210` với 5 khu vực: Tổng quan (`/`), Radar Ý Tưởng (`/ideas`), Trạm Kịch Bản & Storyboard Stills (`/studio/[id]`), Thư Viện Video 9:16 có TikTok Safe-Zone Overlay (`/videos`), và Cài Đặt agy/TTS/OAuth (`/settings`).

## Bắt đầu nhanh

Cần Node.js ≥ 22, [uv](https://docs.astral.sh/uv/), `agy` CLI (đã đăng nhập) và `ffmpeg` (hỗ trợ `h264_nvenc` nếu dùng GPU NVIDIA).

```bash
npm install
npm run test:agy                                   # kiểm tra kết nối agy CLI
npm run dev -w @viup/web                           # mở Web Studio tại http://127.0.0.1:3210
npm run make -- "chủ đề" --format dark-psych       # hoặc tạo video qua CLI
npm run stills -w @viup/video -- out/specs/1-*.json # chụp preview từng cảnh trước khi render full
```

Xem danh sách lệnh đầy đủ tại [CLAUDE.md](CLAUDE.md) và chi tiết lộ trình nâng cấp tại [docs/HYDROGEN_PLAN.md](docs/HYDROGEN_PLAN.md).

## Cấu trúc thư mục

| Thư mục | Vai trò |
|---|---|
| `packages/core` | SQLite (`@libsql/client`) + Drizzle, hàng đợi job, đọc `videos/` & `data/studio.json` |
| `packages/brain` | `agy.ts`, `trends.ts`, `source.ts`, `write.ts`, `validate.ts`, `qa.ts`, `pipeline.ts`, `captions.ts`, `make.ts` |
| `packages/video` | Remotion 4 + GSAP + 2D SVG Rig + 12 scenes + Safe-Zone `Subtitle.tsx` + `scripts/render.ts` |
| `packages/publish` | TikTok OAuth, đẩy video vào Nháp (Drafts), đồng bộ thống kê |
| `apps/web` | Dark TikTok Creator Studio (Next.js 16 + Tailwind CSS v4 + `lucide-react`) |
| `tools/tts` | Python `uv` workspace: VieNeu-TTS, F5-TTS VN, Edge-TTS, `faster-whisper` aligner, FFmpeg master |
| `tools/music` | Bộ tạo nhạc nền & SFX thuần Python (`whoosh`, `vine-boom`, `riser`, `glitch`, `typing`, `record-scratch`) |
| `site/` | Trang chủ, Privacy Policy, Terms of Service trên GitHub Pages cho TikTok App Review |
