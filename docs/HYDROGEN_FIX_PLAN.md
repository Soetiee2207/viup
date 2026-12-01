# VIUP Studio — Kế Hoạch Sửa Lỗi & Tối Ưu Vận Hành (Handoff cho Hydrogen)

> **Mục tiêu:** Sửa triệt để các lỗi chặn trải nghiệm trên Windows & Web Studio (`apps/web`, `packages/brain`, `packages/video`, `packages/publish`), bổ sung **Global Background Task Manager** hiển thị mọi tiến trình đang chạy ngầm, sửa lỗi treo/chậm trang Cài Đặt (`/settings`), sửa luồng đăng nhập TikTok trên Windows, và sửa lỗi render MP4 trên Windows.
> **Ngôn ngữ giao diện & tài liệu:** 100% tiếng Việt.

---

## 1. Bảng Tổng Hợp Lỗi Đã Xác Minh

| Mã | Mức độ | Triệu chứng thực tế | Nguyên nhân gốc rễ (đã kiểm chứng) |
|---|---|---|---|
| **BUG-1** | P0 | Bấm vào **Cài Đặt Studio (`/settings`)** bị đơ / rất chậm / không mở được | 1) `runTtsPreview()` và `runStillsForScript()` trong `apps/web/lib/studio.ts` dùng **`spawnSync`** → khóa cứng toàn bộ single-thread event loop của Next.js trong 15–120s.<br>2) `apps/web/app/settings/page.tsx` gọi `await fetchAvailableModels()` (`agy models`) trực tiếp khi SSR mà `packages/brain/src/agy.ts` **không có timeout & không cache**, và `apps/web` không có `loading.tsx`.<br>3) Nếu model trong `data/studio.json` không khớp danh sách trả về từ `agy models`, `<select>` tự nhảy sai giá trị. |
| **BUG-2** | P0 | Không đăng nhập được TikTok (bấm nút chỉ xoay 3 giây rồi im lặng) | 1) `packages/publish/src/tiktok.ts:96` gọi `spawn('xdg-open', ...)` (chỉ chạy trên Linux, thất bại im lặng trên Windows).<br>2) `apps/web/app/actions.ts` gọi `relogin('tiktok')` với `stdio: 'ignore'` nên nuốt toàn bộ lỗi khi thiếu `secrets/tiktok_client.json` (hiện máy chưa có thư mục `secrets/`).<br>3) Trang `/settings` chưa có UI nhập `client_key` / `client_secret` và chưa hiển thị lỗi / mở trực tiếp link OAuth trên trình duyệt. |
| **BUG-3** | P0 | Không thấy tiến trình đang chạy ngầm; rời trang hoặc F5 là mất; `/logs` luôn trống | 1) `jobsMap` trong `apps/web/lib/studio.ts` chỉ lưu riêng job `render` và chỉ poll cục bộ trong `StudioEditor.tsx`.<br>2) Các tác vụ nặng khác (`Quét Trend`, `Tách 3 Góc`, `Lên Kịch Bản`, `Stills`, `TTS Preview`, `Đẩy Nháp TikTok`, `Đồng bộ Thống kê`) không có tracker chung.<br>3) Trang `apps/web/app/logs/page.tsx` chỉ đọc `data/logs/YYYY-MM-DD.log` của worker cũ, Web Studio không ghi log xuống file này. |
| **BUG-4** | P0 | Bấm **Render Video MP4** bị crash `ENOENT` trên Windows | `packages/video/scripts/render.ts` (dòng 184 & 216) gọi `run('npx', ['remotion', ...])` bằng `spawnSync` **không có `.cmd` / `shell: true`** → Windows báo `ENOENT` vì chỉ có `npx.cmd`. |
| **BUG-5** | P1 | Dashboard (`/`) & `/studio` luôn hiện **"Chưa chấm QA"** dù đã chạy QA | `apps/web/app/api/studio/[id]/qa/route.ts` (và `pipeline.ts`) lưu `scripts.qaReport` dạng **mảng** `[{..., qa: {scores: {...}}}]`, nhưng `minQaScore()` trong `apps/web/lib/pillars.ts` lại đọc `qaReport.scores` ở cấp root. |
| **BUG-6** | P2 | Sai nhãn thư mục Voice Clone trong `/settings` | `apps/web/components/SettingsClient.tsx` ghi `data/voices/` nhưng `voicesRoot()` trong `packages/core/src/videos.ts` lưu tại `assets/voices/`. |

---

## 2. Danh Sách Task Fix Chi Tiết (Thực hiện theo thứ tự F1 → F4)

### Task F1 — Không chặn Event Loop + Hệ thống Theo Dõi Tiến Trình Chạy Ngầm Toàn Cục (`Global Task Manager`)

**Mục tiêu:** Mọi tác vụ chạy lâu đều bất đồng bộ (`spawn` thay cho `spawnSync`), hiển thị realtime xuyên suốt mọi trang trong Studio, không mất khi chuyển tab/F5, và tự động ghi nhật ký vào `data/logs/YYYY-MM-DD.log`.

- [x] **F1.1 — Xây dựng Task Manager trung tâm (`apps/web/lib/tasks.ts`)**
  - Lưu danh sách `StudioTask[]` trên `globalThis` (tránh mất state khi HMR trong Next.js dev mode), giữ tối đa 50 task gần nhất.
  - Kiểu dữ liệu `StudioTask`:
    ```ts
    export type TaskType = 'render' | 'stills' | 'tts' | 'discover' | 'angles' | 'script' | 'drafts' | 'stats' | 'auth';
    export type TaskStatus = 'running' | 'done' | 'error' | 'cancelled';
    export type StudioTask = {
      id: string;
      type: TaskType;
      title: string;          // VD: "Render MP4 · #1 Vì sao bước qua cửa..."
      status: TaskStatus;
      stage: string;          // Mô tả bước hiện tại
      progress: number;       // 0..100
      logs: string[];         // Tối đa 80 dòng gần nhất
      scriptId?: number;
      href?: string;          // Link tới kết quả khi xong (VD: /videos?day=...&file=... hoặc /studio/1)
      error?: string;
      startedAt: number;
      finishedAt?: number;
    };
    ```
  - Hỗ trợ `createTask(...)`, `updateTask(...)`, `appendTaskLog(id, line)`, `finishTask(...)`, `failTask(...)`, `cancelTask(id)` (gọi `child.kill()` nếu gắn tiến trình con), `listTasks()`, `getTask(id)`.
  - Mỗi khi có log mới hoặc đổi trạng thái, **append 1 dòng có timestamp `[HH:mm:ss] [type] ...` vào `data/logs/YYYY-MM-DD.log`** để trang `/logs` luôn hiển thị lịch sử hoạt động thật của Studio.

- [x] **F1.2 — Chuyển toàn bộ `spawnSync` trong `apps/web/lib/studio.ts` sang `spawn` async & đấu nối Task Manager**
  - Thay `runTtsPreview()` và `runStillsForScript()` từ `spawnSync` thành `Promise` dùng `spawn` (không chặn Event Loop Node.js).
  - Gắn `startRenderJob()`, `runStillsForScript()`, `runTtsPreview()`, `/api/ideas/discover`, `/api/ideas/angles`, `/api/ideas/create-script`, `pushDraftsNow`, `refreshStatsNow` vào `apps/web/lib/tasks.ts` để mọi tác vụ đều xuất hiện trong danh sách tiến trình chạy ngầm.
  - Xóa `stdio: 'ignore'` ở `actions.ts` (`pushDraftsNow`, `refreshStatsNow`) — bắt `stdout`/`stderr` đưa vào `appendTaskLog`.

- [x] **F1.3 — Tạo API quản lý tiến trình**
  - `GET /api/jobs` (`apps/web/app/api/jobs/route.ts`): trả `{ok: true, tasks: listTasks(), runningCount: number}`.
  - `GET /api/jobs/[jobId]` (`apps/web/app/api/jobs/[jobId]/route.ts`): đọc từ `tasks.ts` (giữ tương thích field `job` cho `StudioEditor.tsx`).
  - `POST /api/jobs/[jobId]/cancel` (`apps/web/app/api/jobs/[jobId]/cancel/route.ts`): hủy tiến trình đang chạy (`cancelTask(jobId)`).

- [x] **F1.4 — Tạo Widget "Tiến Trình Hoạt Động" toàn cục (`apps/web/components/ActivityCenter.tsx`) & gắn vào `layout.tsx`**
  - Gắn nút/pill trạng thái trên thanh `<header>` trong `apps/web/app/layout.tsx`:
    - Khi có job `running`: hiện chấm xanh/cyan nhấp nháy + `Đang chạy (N)` + tên stage đang chạy + thanh progress mini.
    - Khi không có job chạy: hiện `Tiến trình (0)` (hoặc báo số job vừa xong/lỗi).
    - Tự động poll `GET /api/jobs` mỗi **1.5s** khi có job đang chạy hoặc drawer đang mở (và **6s** khi idle để nhẹ máy).
  - Khi bấm vào sẽ mở **Drawer / Popover Tiến Trình**:
    - Liệt kê tất cả tiến trình đang chạy & lịch sử gần đây: icon theo loại, tiêu đề, `%` progress bar, thời gian chạy, nút **Xem log**, nút **Hủy** (nếu đang chạy), nút **Mở kết quả →** (nếu đã xong).
  - Trong `apps/web/components/StudioEditor.tsx`: khi mount trang `/studio/[id]`, gọi `GET /api/jobs` để tự động khôi phục thanh tiến độ nếu `scriptId` này đang có job render chạy ngầm!

---

### Task F2 — Sửa triệt để trang Cài Đặt Studio (`/settings`) & tốc độ điều hướng

- [x] **F2.1 — Thêm timeout + cache cho `fetchAvailableModels()` trong `packages/brain/src/agy.ts`**
  - Thêm timeout cứng **4000ms** (`child.kill()` + `resolve([])` khi quá giờ) để không bao giờ treo SSR.
  - Thêm cache in-memory 5 phút (`cachedModels`, `cachedAt`) để mở `/settings` gần như tức thì.
  - Đảm bảo trên Windows gọi `agy` an toàn (`windowsHide: true`, xử lý `error` + `close` không double-resolve).

- [x] **F2.2 — Tối ưu `/settings` & thêm `loading.tsx`**
  - Tạo `apps/web/app/loading.tsx` hiển thị skeleton tối giản nền tối `#090b10` để mọi thao tác chuyển trang trên Sidebar đều có phản hồi tức thì.
  - Trong `apps/web/app/settings/page.tsx`: nếu `studio.agy.high / medium / low` đang lưu một model ID chưa có trong mảng `models` trả về từ `agy models`, tự động chèn thêm `{id, label: `${id} (đang lưu)`}` vào đầu danh sách để `<select>` không bị nhảy sai option.
  - Trong `apps/web/components/SettingsClient.tsx`:
    - Sửa nhãn `data/voices/` → `assets/voices/`.
    - Thêm nút **"Làm mới danh sách model"** (gọi API hoặc `router.refresh()`).

---

### Task F3 — Sửa luồng Đăng Nhập TikTok trên Windows + Cấu hình Client Key/Secret ngay trên Studio

- [x] **F3.1 — Sửa mở trình duyệt đa nền tảng trong `packages/publish/src/tiktok.ts`**
  - Thay dòng `spawn('xdg-open', [authUrl], ...)` bằng helper `openBrowser(url)`:
    - Windows (`process.platform === 'win32'`): `spawn('cmd', ['/c', 'start', '', url], {stdio: 'ignore', detached: true, windowsHide: true})`
    - macOS (`darwin`): `spawn('open', [url], ...)`
    - Linux: `spawn('xdg-open', [url], ...)`
  - *(Giúp cả lệnh CLI `npm run tt:auth` lẫn Web Studio đều tự mở được trình duyệt trên Windows.)*

- [x] **F3.2 — Tạo API TikTok OAuth & cấu hình credentials (`apps/web/app/api/auth/tiktok/route.ts`)**
  - `GET /api/auth/tiktok`: trả `{ok, status: AuthStatus, hasClientConfig: boolean, clientKeyMasked?: string, redirectUri: 'http://localhost:8723/callback/'}`.
  - `POST /api/auth/tiktok`:
    - `{action: 'save-client', clientKey, clientSecret}`: tạo thư mục `secrets/` nếu chưa có, ghi `secrets/tiktok_client.json` (`{client_key, client_secret}`). Validate không rỗng.
    - `{action: 'start-auth'}`:
      - Kiểm tra `secrets/tiktok_client.json` đã điền thật chưa (chưa thì trả HTTP 400 kèm thông báo rõ ràng: *"Chưa có TikTok Client Key & Client Secret. Hãy điền ở mục Cài Đặt Studio → Kết nối TikTok trước."*).
      - Khởi chạy tiến trình `packages/publish/src/cli.ts tiktok:auth` qua **Task Manager** (`type: 'auth'`), bắt `stdout` lấy dòng `https://www.tiktok.com/v2/auth/authorize/?...` (timeout 5s) rồi **trả `{ok: true, authUrl, taskId}` về cho trình duyệt** để client chủ động `window.open(authUrl, '_blank')` (không bị phụ thuộc mở browser từ server nền).
      - Nếu cổng `8723` đang bận hoặc lỗi khác, trả thẳng lỗi rõ ràng về UI.

- [x] **F3.3 — Nâng cấp UI Kết nối TikTok trong `SettingsClient.tsx` & `ReloginButton.tsx`**
  - Trong `apps/web/components/ReloginButton.tsx`:
    - Thay vì gọi Server Action `relogin()` im lặng, gọi `POST /api/auth/tiktok` (`{action: 'start-auth'}`).
    - Nếu trả về `authUrl`: tự mở tab mới `window.open(data.authUrl, '_blank', 'noopener')` + hiện link dự phòng để bấm nếu bị chặn popup.
    - Nếu trả lỗi (thiếu `client_key`/`client_secret`): hiển thị thông báo lỗi rõ ràng + nút chuyển thẳng tới `/settings#tiktok-auth`.
  - Trong `apps/web/components/SettingsClient.tsx` (section `#tiktok-auth`):
    - Thêm form nhập **TikTok Client Key** & **TikTok Client Secret** (kèm hướng dẫn Redirect URI `http://localhost:8723/callback/` để copy nhanh) + nút **"Lưu Client Key/Secret"**.
    - Hiển thị rõ lý do lỗi chi tiết từ `AuthStatus.message` (không chỉ nói chung chung).

---

### Task F4 — Sửa lỗi Render MP4 trên Windows & logic QA Score

- [x] **F4.1 — Sửa lỗi `npx` `ENOENT` trên Windows trong `packages/video/scripts/render.ts`**
  - Đổi helper `run` (hoặc tạo `const npxBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';` kèm `shell: process.platform === 'win32'` khi gọi `npx.cmd`) cho cả 2 lệnh:
    - `remotion render Short ...` (dòng 184)
    - `remotion still Short ...` (dòng 216)
  - Lưu ý xử lý đúng đường dẫn có dấu cách nếu có (truyền args sạch, không nối chuỗi command thủ công).

- [x] **F4.2 — Sửa logic `minQaScore()` trong `apps/web/lib/pillars.ts`**
  - Hỗ trợ cả 2 định dạng `qaReport`:
    - Dạng mảng (chuẩn hiện tại từ `pipeline.ts` & `/api/studio/[id]/qa`): lấy phần tử cuối `const latest = Array.isArray(qaReport) ? qaReport.at(-1) : qaReport;` rồi đọc `latest?.qa?.scores ?? latest?.scores`.
  - Kiểm tra hiển thị điểm QA (VD: `QA 4/5`) hiển thị đúng trên cả `/` (Dashboard) và `/studio`.

---

## 3. Quy Ước Code & Giới Hạn Bắt Buộc

1. **TypeScript chạy trực tiếp bằng Node** ở `packages/*` và `worker/*`: import nội bộ phải có đuôi `.ts`, **không dùng** `enum`, `namespace`, `parameter properties`.
2. **Không động đến:** `site/`, `.github/workflows/pages.yml`, `docs/audit/`, `packages/core/src/db.ts`, `queue.ts`, `env.ts`, `data/viup.db`, `videos/`.
3. **Môi trường Windows PowerShell 5.1:** Không dùng `&&` trong command shell; dùng `;` hoặc `if ($LASTEXITCODE -eq 0) { ... }`.
4. **Không thêm `spawnSync` mới** trong `apps/web` — mọi tiến trình con đều phải chạy async bằng `spawn` và đi qua `apps/web/lib/tasks.ts`.

---

## 4. Checklist Nghiệm Thu (Bắt Buộc Chạy Sau Khi Fix)

1. `npm run typecheck` → **0 lỗi** trên toàn bộ 6 workspaces.
2. `npm run build -w @viup/web` → **build thành công** (`exit code 0`), compile đủ các route mới (`/api/jobs`, `/api/jobs/[jobId]/cancel`, `/api/auth/tiktok`, `loading.tsx`).
3. **Smoke-test HTTP 200** trên production/dev server cho toàn bộ route: `/`, `/ideas`, `/studio`, `/studio/1`, `/videos`, `/settings`, `/stats`, `/logs`, `/api/jobs`, `/api/auth/tiktok`.
4. **Đo thời gian mở `/settings`:** phản hồi nhanh, không treo khi chạy song song 1 tác vụ nền.
5. **Kiểm tra TikTok Auth error handling:** khi chưa có `secrets/tiktok_client.json`, bấm "Kết nối TikTok" phải trả JSON lỗi rõ ràng hướng dẫn điền Client Key/Secret (không im lặng).
6. **Kiểm tra Render trên Windows:** chạy thử `node scripts/render.ts out/specs/1-vi-sao-buoc-qua-cua-la-nao-quen-sach.json --out out/test-win.mp4` (hoặc kiểm tra `npx.cmd remotion --version` qua helper mới) xác nhận không còn lỗi `ENOENT` khi gọi Remotion.
7. **Kiểm tra QA Score:** vào `/` và `/studio`, kịch bản `#1` (đã có `qaReport` trong DB) phải hiển thị đúng badge điểm `QA X/5` thay vì `"Chưa chấm QA"`.
