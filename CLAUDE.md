# viup

Studio làm video ngắn TikTok 9:16 hoạt hình **2D thuần code** (nhân vật người 2D cách điệu SVG Rig + GSAP + Remotion 4) tiếng Việt. Trả lời & viết tài liệu bằng **tiếng Việt**.
Kế hoạch kiến trúc đang theo: [docs/HYDROGEN_PLAN.md](docs/HYDROGEN_PLAN.md).

## 4 Gen Z Content Pillars (`100% TikTok`)
- `weird-mystery`: Bí ẩn & Điều lạ
- `dark-psych`: Tâm lý học đen & Hành vi con người
- `bizarre-fact`: Sự thật khó tin & Khoa học quái đản
- `internet-lore`: Lore, Bí ẩn & Trend Internet

## Cấu trúc codebase
- `packages/core` — SQLite (`@libsql/client`) + Drizzle (`schema.ts`, `db.ts`, `queue.ts`, `env.ts`, `videos.ts` với `readStudioSettings`/`writeStudioSettings`).
- `packages/brain` — `agy.ts` (gọi `agy` CLI, mặc định `gemini-4-hydrogen-medium` / `low`, đọc cấu hình từ `data/studio.json`), `trends.ts` (Arctic Shift Reddit, Google Trends VN, Google News VN, Wikipedia Unusual, `scrapeUrl`), `source.ts`, `write.ts`, `validate.ts`, `qa.ts`, `pipeline.ts`, `formats.ts`, `ideas.ts`, `captions.ts`, `make.ts`.
- `packages/video` — Remotion + GSAP SVG Rig 2D: `types.ts` (VideoSpec v2), `motion/`, `rig/`, `scenes/` (12 hoạt cảnh kể chuyện), `Background.tsx`, `Subtitle.tsx` (TikTok Safe-Zone), `Cover.tsx`, `Short.tsx`, `scripts/render.ts` (`h264_nvenc` / `libx264`).
- `packages/publish` — TikTok OAuth (`auth.ts`, `tiktok.ts`, `drafts.ts`, `stats.ts`, `cli.ts`); token trong `secrets/`.
- `apps/web` — Next.js 16 + Tailwind CSS v4 + `lucide-react` Dark Creator Studio (`/` Tổng quan, `/ideas` Radar Ý Tưởng, `/studio/[id]` Trạm Kịch Bản & Storyboard, `/videos` Thư Viện Video + TikTok Safe-Zone Overlay, `/settings` Cài đặt `agy`/TTS/OAuth, `/stats`, `/logs`).
- `tools/tts` — Python `uv` workspace: `make_voice.py`, `engines/{vieneu,f5_vn,edge}.py`, `align.py` (`faster-whisper` CUDA), `master.py` (`-14 LUFS`).
- `tools/music` — `make_sfx.py`, `make_loop.py`.
- `site/` — GitHub Pages (Trang chủ, Privacy, Terms cho TikTok audit).

## Lệnh thường dùng
```bash
npm install
npm run typecheck                                    # kiểm tra TypeScript toàn bộ 6 workspaces
npm run test:agy                                     # test agy CLI
npm run dev -w @viup/web                             # mở Web Studio tại http://127.0.0.1:3210
npm run make -- "chủ đề" --format weird-mystery      # tạo kịch bản + render MP4 qua CLI
npm run make -- --ideas --discover                   # quét trend vào SQLite
npm run stills -w @viup/video -- out/specs/1-*.json  # render ảnh storyboard + sheet.png trước khi render MP4
npm run tt:auth                                      # đăng nhập TikTok OAuth
npm run drafts [-- YYYY-MM-DD]                       # đẩy video vào Nháp TikTok
npm run stats                                        # đồng bộ lượt xem TikTok -> data/stats.json
```

## Quy ước code
- TypeScript trong `packages/*` & `worker/*` chạy **trực tiếp bằng Node** (type stripping): import nội bộ bắt buộc ghi đuôi `.ts`, không dùng `enum` / `namespace` / `parameter properties`.
- Trước khi render full MP4 cho thay đổi visual, kiểm tra nhanh bằng `npm run stills -w @viup/video` hoặc nút "Xem trước Storyboard" trên `/studio/[id]`.
- Không sửa các file giữ nguyên trạng: `site/`, `.github/workflows/pages.yml`, `packages/publish/src/tiktok.ts`, `auth.ts`, `packages/core/src/db.ts`, `queue.ts`, `env.ts`.
