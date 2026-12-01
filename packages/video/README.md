# @viup/video — Engine Hoạt Hình 2D SVG Rig + GSAP + Remotion

Biến `VideoSpec` v2 (`spec.json`) thành video TikTok 9:16 **1080×1920** thuần code 2D:

- **Nhân vật 2D cách điệu (`src/rig/`)**: `HumanRig.tsx` + `Face.tsx` + `Hands.tsx` hỗ trợ 8 tư thế (`idle`, `point`, `think`, `shock`, `shrug`, `whisper`, `mindblown`, `hold-prop`), 6 cảm xúc, lip-sync theo amplitude envelope từng khung hình.
- **12 hoạt cảnh kể chuyện (`src/scenes/`)**: `HookSlamScene`, `NarratorStageScene`, `EvidenceBoardScene`, `MapPinScene`, `TimelineScene`, `StatRevealScene`, `SplitCompareScene`, `ChatBubbleScene`, `DialogueStageScene`, `ObjectSpotlightScene`, `MindBlownScene`, `DebateCtaScene`.
- **Motion & Camera (`src/motion/`)**: `useMotion.ts`, `CameraRig.tsx` (zoom-punch, pan, shake), `TransitionFX.tsx`.
- **Phụ đề & An toàn TikTok (`src/Subtitle.tsx`)**: Pop từng cụm 2–4 từ trong vùng an toàn TikTok 9:16, không bị UI bên phải hoặc caption đáy che.
- **Lồng tiếng & Audio (`tools/tts/` & `tools/music/`)**: Hỗ trợ VieNeu-TTS CUDA (mặc định), F5-TTS VN voice cloning, Edge-TTS, `faster-whisper` word alignment, mastering `-14 LUFS`, SFX tự tổng hợp (`whoosh`, `pop`, `boing`, `ding`, `scratch`, `vine-boom`, `riser`, `glitch`, `typing`, `record-scratch`).

## Lệnh chạy trong `packages/video/`

```bash
npm run stills -- out/specs/1-*.json   # chụp preview từng cảnh + out/stills/sheet.png
npm run render -- out/specs/1-*.json   # render full MP4 1080×1920 (mặc định ưu tiên NVIDIA h264_nvenc)
npm run studio                         # mở Remotion Studio
```
