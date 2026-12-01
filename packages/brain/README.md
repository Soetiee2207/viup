# @viup/brain — Trend Radar, Biên kịch VideoSpec v2 & QA bằng agy CLI

```bash
npm run test:agy                                            # kiểm tra agy CLI (mặc định gemini-4-hydrogen-medium)
npm run make -- "chủ đề" --format weird-mystery [--stills]  # tạo kịch bản + render MP4 hoặc stills
npm run make -- "chủ đề" --format dark-psych --no-render    # chỉ xuất JSON VideoSpec v2
npm run make -- --ideas --discover                          # quét trend Reddit / Google Trends / Wiki vào SQLite
npm run make -- --auto [--days N]                           # tự động chọn chủ đề & sản xuất video
npm run recaption [-- YYYY-MM-DD]                           # viết lại caption/hashtag TikTok cho video đã làm
```

## 4 Gen Z Content Pillars (`TikTok 100%`)
- `weird-mystery`: Bí ẩn & Điều lạ
- `dark-psych`: Tâm lý học Gen Z & Hành vi con người
- `bizarre-fact`: Sự thật khó tin & Khoa học quái đản
- `internet-lore`: Lore & Trend Internet

## Luồng xử lý
1. **Crawler (`trends.ts` & `ideas.ts`)**: Thu thập dữ liệu thật từ Reddit Arctic Shift API, Google Trends VN RSS, Google News VN RSS, Wikipedia Unusual & đọc nội dung bất kỳ URL nào (`scrapeUrl`), hỗ trợ tách 3 góc kể chuyện qua `proposeAngles`.
2. **Biên kịch (`write.ts` + `formats.ts`)**: Gọi `agy` CLI (`agy.ts` đọc model từ `data/studio.json` hoặc env `AGY_MODEL_*`), sinh `VideoSpec` v2 với 12 scene archetypes (`hook-slam`, `evidence-board`, `map-pin`, `timeline`, `stat-reveal`, `split-compare`, `chat-bubble`, `dialogue-stage`, `object-spotlight`, `mind-blown`, `debate-cta`, `narrator-stage`), `pose`, `camera`, `sfx`, `visualData`.
3. **Kiểm tra & QA (`validate.ts` & `qa.ts`)**: Kiểm tra cấu trúc bằng code (độ dài 80–195 chữ, 5–16 câu, icon hợp lệ, scene & visualData) trước khi chấm QA bằng `agy` CLI (tối đa 3 lượt viết lại).
4. **Caption TikTok (`captions.ts`)**: Tạo caption cuốn hút kèm hashtag tối ưu cho TikTok.
