# VIUP Studio — Kế Hoạch Tích Hợp Upload YouTube Shorts Song Song TikTok (Handoff cho Hydrogen)

> **Mục tiêu:** Khôi phục và nâng cấp luồng **YouTube Shorts** (OAuth 2.0 + Upload video + Thống kê) để mỗi video `9:16` tạo từ Studio có thể đẩy lên **cả TikTok (Drafts) lẫn YouTube Shorts (Private / Unlisted / Public)** trực tiếp trên giao diện Dark Creator Studio (Windows-friendly, chạy async qua Global Task Manager, không ảnh hưởng luồng TikTok hiện tại).
> **Tham chiếu code cũ trong Git:** Commit `c19cd67` có sẵn bản gốc `packages/publish/src/youtube.ts` (`git show c19cd67:packages/publish/src/youtube.ts`) — dùng làm nền tảng và nâng cấp theo kiến trúc Studio mới.

---

## 1. Kiến Trúc Tổng Quan (TikTok + YouTube Shorts)

```mermaid
flowchart LR
    MP4["videos/YYYY-MM-DD/N-slug.mp4 + .txt"] --> UI["/videos (VideoLibraryClient)"]
    UI -->|"Đẩy Nháp TikTok"| TT["packages/publish/src/tiktok.ts"]
    UI -->|"Up YouTube Shorts (Private/Unlisted/Public)"| YT["packages/publish/src/youtube.ts"]
    TT --> UP["uploads.json { tiktok, youtube }"]
    YT --> UP
    UI -->|"Theo dõi realtime"| TM["apps/web/lib/tasks.ts (ActivityCenter)"]
```

---

## 2. Danh Sách Task Chi Tiết (Thực hiện theo thứ tự Y1 → Y4)

### Task Y1 — Mở rộng kiểu dữ liệu & Caption cho YouTube Shorts (`@viup/core`, `@viup/brain`)

- [x] **Y1.1 — Cập nhật `packages/core/src/schema.ts`**
  - Mở rộng `posts.platform` enum từ `['tiktok']` thành `['tiktok', 'youtube']`.

- [x] **Y1.2 — Cập nhật `packages/core/src/videos.ts`**
  - Mở rộng `Uploads`:
    ```ts
    export type PublishPlatform = 'tiktok' | 'youtube';
    export type Uploads = Record<string, Partial<Record<PublishPlatform, UploadRecord>>>;
    ```
  - Mở rộng `PublishSettings`:
    ```ts
    export type YoutubePrivacy = 'private' | 'unlisted' | 'public';
    export type PublishSettings = {
      tiktok: boolean;
      youtube: boolean;
      youtubePrivacy: YoutubePrivacy;
    };
    ```
    Mặc định: `{tiktok: true, youtube: false, youtubePrivacy: 'private'}` (tương thích ngược với `data/publish.json` cũ).
  - Mở rộng `StatItem['platform']`: `'tiktok' | 'youtube'`.
  - Mở rộng `Caption` & `parseCaption(txt)`:
    - Thêm `youtubeTitle: string` (đọc mục `YouTube Shorts (tiêu đề):`, nếu không có thì fallback `title` + ` #Shorts` cắt gọn ≤ 100 ký tự).
    - Thêm `youtubeDescription: string` (đọc mục `YouTube Shorts (mô tả):`, nếu không có thì fallback `caption` + `\n\n#Shorts`).
    - Giữ tương thích ngược 100% với các file `.txt` đã render trước đó.

- [x] **Y1.3 — Cập nhật `packages/brain/src/captions.ts`**
  - Bổ sung 2 block vào output của `captionText()`:
    - `YouTube Shorts (tiêu đề):` — tiêu đề thu hút ≤ 100 ký tự, có `#Shorts`.
    - `YouTube Shorts (mô tả):` — câu hook + câu hỏi thảo luận + tối đa 5 hashtag phù hợp (`#Shorts`).

---

### Task Y2 — Khôi phục & Nâng cấp `packages/publish/src/youtube.ts` (Windows-safe)

- [x] **Y2.1 — Tạo lại `packages/publish/src/youtube.ts`** (tham khảo `git show c19cd67:packages/publish/src/youtube.ts` và nâng cấp):
  - `loadClient()`: đọc `secrets/youtube_client.json`, hỗ trợ cả định dạng JSON tải thẳng từ Google Cloud Console (`installed` hoặc `web`) lẫn dạng phẳng `{client_id, client_secret}` (tự điền mặc định `auth_uri: 'https://accounts.google.com/o/oauth2/v2/auth'` và `token_uri: 'https://oauth2.googleapis.com/token'` nếu thiếu).
  - `youtubeAuth()`:
    - Dùng loopback `127.0.0.1` cổng động (`server.listen(0, '127.0.0.1')`) + PKCE `S256` + `access_type: 'offline'` + `prompt: 'consent'`.
    - In `authUrl` trên một dòng riêng biệt để `/api/auth/youtube` bắt được.
    - Mở trình duyệt đa nền tảng (chỉ chạy khi `!process.env.VIUP_OAUTH_NO_BROWSER`):
      - Windows: `spawn(/*turbopackIgnore: true*/ 'rundll32', ['url.dll,FileProtocolHandler', authUrl.toString()], {stdio: 'ignore', detached: true, windowsHide: true})`
      - macOS: `open` · Linux: `xdg-open`
    - Phân biệt rõ lỗi `error` / thiếu `code` / lệch `state`.
  - `youtubeStatus()`: kiểm tra & tự refresh token, trả `AuthStatus`.
  - `youtubeUpload(video: YoutubeUpload)`:
    - Upload resumable lên YouTube Data API v3 (`uploadType=resumable`).
    - Tự đảm bảo `title` ≤ 100 ký tự (chèn `#Shorts` nếu chưa có), `categoryId: '24'`, `defaultLanguage: 'vi'`, `selfDeclaredMadeForKids: false`.
    - Trả về `{id, url: 'https://youtu.be/' + id, studioUrl: 'https://studio.youtube.com/video/' + id + '/edit', privacy}`.
  - `youtubeStats()`: lấy danh sách video công khai + lượt xem, thích, bình luận (trả `StatItem[]` với `platform: 'youtube'`).

- [x] **Y2.2 — Đấu nối `packages/publish/src/{index,cli,drafts,stats}.ts` & root `package.json`**
  - `index.ts`: export `youtubeAuth`, `youtubeStatus`, `youtubeUpload`, `youtubeStats`, `type YoutubeUpload`.
  - `cli.ts`: thêm lại `youtube:auth` và `youtube:upload [file.mp4] [--privacy private|unlisted|public]`.
  - Root `package.json`: thêm script `"yt:auth": "node packages/publish/src/cli.ts youtube:auth"` và `"yt:upload": "node packages/publish/src/cli.ts youtube:upload"`.
  - `drafts.ts`: nâng cấp `pushDrafts(day, log, opts?: {platform?: 'all' | 'tiktok' | 'youtube'})` đẩy theo `PublishSettings` (hoặc ép theo `opts.platform`), bỏ qua video đã có `uploads[file][platform]?.id`, lưu `id` + `url` vào `uploads.json`.
  - `stats.ts`: đồng bộ song song cả `tiktokStats()` và `youtubeStats()`; nếu 1 nền tảng chưa đăng nhập hoặc lỗi thì vẫn giữ kết quả nền tảng còn lại.

---

### Task Y3 — API & Server Actions YouTube trong Web Studio (`apps/web`)

- [x] **Y3.1 — Mở rộng `apps/web/lib/auth.ts`, `pillars.ts`, `viup.ts`**
  - `auth.ts`: `AUTH_PLATFORMS = ['tiktok', 'youtube'] as const`, gọi `youtubeStatus()` khi `p === 'youtube'`.
  - `pillars.ts` & `viup.ts`: `Platform = 'tiktok' | 'youtube'`, `PLATFORMS = ['tiktok', 'youtube'] as const`, `PLATFORM_LABEL = {tiktok: 'TikTok', youtube: 'YouTube Shorts'}`. Bổ sung `youtubeTitle`, `youtubeDescription` vào `VideoItem`.

- [x] **Y3.2 — Tạo API cấu hình & OAuth YouTube (`apps/web/app/api/auth/youtube/route.ts`)**
  - `GET`: trả `{ok: true, status, hasClientConfig, clientIdMasked}`.
  - `POST`:
    - `{action: 'save-client', rawJson?: string, clientId?: string, clientSecret?: string}`:
      - Nếu có `rawJson`: parse JSON Google OAuth (`installed`/`web`), validate có `client_id` & `client_secret` rồi lưu nguyên chuẩn vào `secrets/youtube_client.json`.
      - Nếu có `clientId` & `clientSecret`: bọc vào `{installed: {client_id, client_secret, auth_uri: 'https://accounts.google.com/o/oauth2/v2/auth', token_uri: 'https://oauth2.googleapis.com/token'}}` rồi lưu vào `secrets/youtube_client.json`.
    - `{action: 'start-auth'}`:
      - Chưa có `secrets/youtube_client.json` hợp lệ → trả HTTP `400` `{ok: false, missingConfig: true, error: 'Chưa có cấu hình Google OAuth (secrets/youtube_client.json). Hãy tải file JSON hoặc nhập Client ID/Secret ở Cài Đặt Studio → Kết nối YouTube.'}`.
      - Hủy các task `auth` YouTube đang chạy trước đó (nếu có), chạy `packages/publish/src/cli.ts youtube:auth` qua `apps/web/lib/tasks.ts` (`type: 'auth'`, env `VIUP_OAUTH_NO_BROWSER: '1'`), bắt dòng `https://accounts.google.com/...` và trả `{ok: true, authUrl, taskId}`.

- [x] **Y3.3 — Tạo API Upload từng video lên YouTube Shorts (`apps/web/app/api/videos/upload/route.ts`)**
  - `POST` body: `{day: string, file: string, platform: 'youtube' | 'tiktok', privacy?: 'private' | 'unlisted' | 'public'}`.
  - Validate đường dẫn bằng `safeVideoPath(day, file)`.
  - Chạy bất đồng bộ qua `apps/web/lib/tasks.ts` (`type: 'drafts'`, tiêu đề `Up YouTube Shorts · <file>` hoặc `Đẩy Nháp TikTok · <file>`), cập nhật `uploads.json` khi xong, trả ngay `{ok: true, taskId}` để người dùng theo dõi trong `ActivityCenter` và không chặn giao diện.

- [x] **Y3.4 — Cập nhật `apps/web/app/api/settings/route.ts`**
  - Cho phép lưu `{publish: {tiktok: boolean, youtube: boolean, youtubePrivacy: 'private' | 'unlisted' | 'public'}}` (vẫn giữ tương thích ngược nếu payload cũ gửi `draftTiktok`).

---

### Task Y4 — Giao Diện YouTube Shorts Trên Dark Creator Studio (`apps/web`)

- [x] **Y4.1 — Cập nhật Header (`apps/web/app/layout.tsx`) & `ReloginButton.tsx`**
  - `ReloginButton.tsx`: dùng nhãn & link động theo `platform` (`tiktok` → `/settings#tiktok-auth`, `youtube` → `/settings#youtube-auth`), hiển thị tên nền tảng đúng (`TikTok` / `YouTube`).
  - `layout.tsx`: hiển thị gọn trạng thái 2 nền tảng (badge TikTok + badge YouTube; nếu cả 2 sẵn sàng hiện xanh, thiếu nền tảng nào hiện pill cảnh báo nhẹ kèm nút đăng nhập nhanh).

- [x] **Y4.2 — Thêm cấu hình YouTube vào `/settings` (`settings/page.tsx` & `SettingsClient.tsx`)**
  - Thêm section `#youtube-auth` — **Kết nối YouTube Shorts (Google OAuth)**:
    - Hiển thị trạng thái `youtubeStatus.message` + `Client ID` đã che (nếu có).
    - Nút **Kết nối YouTube** / **Đăng nhập lại YouTube** (`<ReloginButton platform="youtube" />`).
    - Form cấu hình nhanh hỗ trợ **2 cách**:
      1. Chọn / tải trực tiếp file `client_secret_*.json` tải từ Google Cloud Console (đọc nội dung JSON gửi lên `save-client`), HOẶC
      2. Nhập tay `Client ID` & `Client Secret`.
    - Checkbox **Bật đẩy YouTube Shorts khi đẩy hàng loạt** + dropdown chọn **Quyền riêng tư mặc định** (`Riêng tư (Private)` / `Không công khai (Unlisted)` / `Công khai (Public)`).

- [x] **Y4.3 — Nâng cấp Thư Viện Video (`/videos` — `videos/page.tsx` & `VideoLibraryClient.tsx`)**
  - Trong cột chi tiết video bên phải:
    - Thêm tab chuyển nhanh hoặc 2 khối riêng: **Caption TikTok** và **Tiêu đề & Mô tả YouTube Shorts** (kèm `CopyButton`).
    - Thêm nút **"Up YouTube Shorts"** cho video đang chọn (kèm dropdown nhỏ chọn nhanh `Private` / `Unlisted` / `Public`, gọi `POST /api/videos/upload`).
    - Hiển thị badge trạng thái upload YouTube (`Đã up YouTube` kèm link mở thẳng `https://studio.youtube.com/video/<id>/edit` hoặc `https://youtu.be/<id>`) và nút đánh dấu **Đã đăng YouTube** (`togglePosted(day, file, 'youtube')`).
  - Giữ nút đẩy hàng loạt theo ngày cho cả TikTok & YouTube (chỉ hiện cho nền tảng đã kết nối).

- [x] **Y4.4 — Nâng cấp Trang Thống Kê (`/stats` — `apps/web/app/stats/page.tsx`)**
  - Hiển thị KPI tổng hợp cả **TikTok** và **YouTube Shorts** (thêm bộ lọc nhanh `?platform=all|tiktok|youtube`), và gắn badge nền tảng (`TikTok` màu cyan/rose, `YouTube` màu đỏ) cho từng dòng video trong bảng chi tiết.

---

## 3. Quy Ước Code & Giới Hạn Bắt Buộc

1. **TypeScript chạy trực tiếp bằng Node** ở `packages/*` & `worker/*`: import nội bộ bắt buộc ghi đuôi `.ts`, không dùng `enum` / `namespace` / `parameter properties`.
2. **Không dùng `spawnSync`** trong `apps/web` — mọi tiến trình OAuth / Upload phải chạy bất đồng bộ qua `apps/web/lib/tasks.ts`.
3. **Không động đến:** `site/`, `.github/workflows/pages.yml`, `docs/audit/`, `packages/core/src/db.ts`, `queue.ts`, `env.ts`, `secrets/`, `data/`, `videos/`.
4. **Bảo mật:** Không bao giờ log hoặc trả `client_secret` / `refresh_token` / `access_token` ra API response.
5. **Windows PowerShell 5.1:** Không dùng `&&`; dùng `;` hoặc `if ($LASTEXITCODE -eq 0) { ... }`.

---

## 4. Checklist Nghiệm Thu (Bắt Buộc Chạy Trước Khi Bàn Giao)

1. `npm run typecheck` → **0 lỗi** trên cả `6` workspaces.
2. `npm run build -w @viup/web` → build production **Next.js `16.4.6`** thành công (`exit code 0`), compile đủ `/api/auth/youtube`, `/api/videos/upload`.
3. Kiểm tra không có `spawnSync` trong `apps/web`.
4. Smoke-test HTTP `200` trên server cho `/`, `/videos`, `/settings`, `/stats`, `/api/auth/youtube`, `/api/auth/tiktok`, `/api/jobs`.
5. Kiểm tra `POST /api/auth/youtube` (`{"action":"start-auth"}`) khi chưa có `secrets/youtube_client.json` → trả HTTP `400` với `missingConfig: true` và thông báo tiếng Việt rõ ràng.
6. Kiểm tra `parseCaption()` tương thích ngược với cả file `.txt` cũ (chỉ có TikTok) lẫn file `.txt` mới (có thêm YouTube Shorts).
7. Kiểm tra quét secret: không có file nào trong `secrets/` được theo dõi bởi Git (`git status` không hiện `secrets/`).
