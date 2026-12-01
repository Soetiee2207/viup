---
id: detective-noir
name: Detective Noir (Bí Ẩn Điều Tra)
mood: mystery
captionPreset: mystery-glow
cutCadenceSec: [1.8, 2.4]
preferredRecipes:
  - hook-whisper-mystery
  - evidence-red-thread
  - evidence-classified-dossier
  - evidence-map-radar
  - spotlight-redact
  - twist-subdrop-shock
  - cta-debate-question
preferredCameras: [dolly-in, dutch-tilt, closeup, handheld-breath]
preferredTransitions: [iris, whip-right, glitch-cut, wipe-up]
beatSync: true
---

# Hướng Dẫn Đạo Diễn: Detective Noir

- **Không khí:** Tối, bí ẩn, giống hồ sơ mật đang được mở khóa dần dưới ánh đèn pin.
- **Nhịp cắt:** 1.8–2.4 giây mỗi beat; ưu tiên khớp beat nhạc ở các cú mở khóa hồ sơ hoặc chuyển địa điểm.
- **Quy tắc hình ảnh:**
  - Hook mở đầu bằng `hook-whisper-mystery` hoặc `hook-impact-slam` kèm `glitch-cut`.
  - Đoạn giữa xoay vòng giữa `evidence-red-thread`, `evidence-classified-dossier`, `evidence-map-radar` và `setup-object-orbit`.
  - Gắn `cueWord` cho từng thẻ chứng cứ hoặc từng dòng hồ sơ mật để hiệu ứng bật lên đúng từ khóa giọng đọc nhắc tới.
  - Cú lật cuối dùng `twist-subdrop-shock` với `sub-drop` và `preCutSfx: riser`.
- **Tránh:** Chuyển cảnh quá nhí nhảnh (`boing`, `spin`); nhãn badge vượt quá 4 từ.
