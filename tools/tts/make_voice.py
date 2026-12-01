# /// script
# requires-python = ">=3.10"
# dependencies = ["edge-tts>=7.0", "faster-whisper>=1.1", "numpy>=1.26", "soundfile>=0.12", "vieneu"]
# ///
"""Đọc spec.json -> tạo giọng đọc tiếng Việt biểu cảm (VieNeu-TTS / F5-TTS / Edge-TTS)
+ Forced Word Alignment (faster-whisper CUDA) + Audio Mastering (-14 LUFS) -> voice.wav & manifest.json.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
import wave
from pathlib import Path

if sys.platform == "win32" and hasattr(os, "add_dll_directory"):
    os.add_dll_directory(os.path.dirname(sys.executable))

for _stream in (sys.stdout, sys.stderr):
    if hasattr(_stream, "reconfigure"):
        _stream.reconfigure(encoding="utf-8", errors="replace")

sys.path.insert(0, str(Path(__file__).resolve().parent))

from align import align_words, transcribe_words
from engines import EdgeEngine, F5VnEngine, VieNeuEngine, VoiceEngine, detect_device
from engines.base import SAMPLE_RATE
from master import TIKTOK_GAP_SECONDS, compute_envelope, master_audio, trim_line_silence

FPS = 30
EMOTIONS = {"vui", "buon", "ngacnhien", "binhthuong", "nghingo", "hoanghot"}


def load_spec(path: Path) -> dict:
    if path.suffix.lower() != ".json":
        raise SystemExit(f"Chỉ hỗ trợ spec JSON (VideoSpec), nhận được: {path}")
    spec = json.loads(path.read_text(encoding="utf-8"))
    lines = spec.get("lines") or []
    if not lines:
        raise SystemExit(f"{path} không có câu thoại nào")
    for i, line in enumerate(lines, 1):
        if not str(line.get("text", "")).strip():
            raise SystemExit(f'Câu {i} thiếu "text"')
        line.setdefault("emotion", "binhthuong")
        if line["emotion"] not in EMOTIONS:
            raise SystemExit(f'Câu {i}: cảm xúc không hợp lệ "{line["emotion"]}"')
    return spec


def build_engine(name: str, device: str) -> VoiceEngine:
    if name == "vieneu":
        return VieNeuEngine(device=device)
    if name == "f5":
        return F5VnEngine(device=device)
    if name == "edge":
        return EdgeEngine()
    raise SystemExit(f"Engine TTS không hợp lệ: {name} (chọn: vieneu | f5 | edge)")


def main() -> None:
    parser = argparse.ArgumentParser(description="Tạo giọng đọc tiếng Việt + manifest cho Remotion")
    parser.add_argument("script", type=Path, help="Đường dẫn tới spec.json")
    parser.add_argument("--out", type=Path, required=True, help="Thư mục xuất voice.wav + manifest.json")
    parser.add_argument("--engine", default="vieneu", choices=["vieneu", "f5", "edge"], help="TTS engine")
    parser.add_argument("--voice", default="vieneu-default", help="ID giọng preset")
    parser.add_argument("--rate", default="+12%", help="Tốc độ (dùng cho edge-tts)")
    parser.add_argument("--ref-audio", type=Path, default=None, help="File audio mẫu (.wav/.mp3) để voice clone")
    parser.add_argument("--ref-text", default=None, help="Transcript của file audio mẫu")
    parser.add_argument("--device", default="auto", choices=["auto", "cuda", "cpu"], help="Thiết bị chạy inference")
    parser.add_argument("--strict", action="store_true", help="Không tự fallback sang edge-tts khi engine chính lỗi")
    args = parser.parse_args()

    resolved_device = detect_device(args.device)
    spec = load_spec(args.script)
    lines = spec["lines"]

    engine = build_engine(args.engine, resolved_device)
    fallback_engine: EdgeEngine | None = None
    active_engine_name = args.engine

    gap = b"\x00\x00" * int(SAMPLE_RATE * TIKTOK_GAP_SECONDS)
    pcm = bytearray()

    for i, line in enumerate(lines, 1):
        print(f"[{i}/{len(lines)}] ({active_engine_name}/{resolved_device}) {line['text']}")
        speaker = line.get("speaker") or "host"
        guest_voice = (spec.get("guest") or {}).get("voice")
        try:
            res = engine.synthesize(
                line["text"],
                voice=args.voice,
                speaker=speaker,
                emotion=line.get("emotion", "binhthuong"),
                delivery=line.get("delivery"),
                rate=args.rate,
                guest_voice=guest_voice,
                ref_audio=args.ref_audio,
                ref_text=args.ref_text,
            )
        except Exception as exc:
            if args.strict or active_engine_name == "edge":
                raise
            print(f"  ⚠ {active_engine_name} lỗi ({exc}) -> fallback sang edge-tts")
            fallback_engine = fallback_engine or EdgeEngine()
            engine = fallback_engine
            active_engine_name = "edge"
            res = engine.synthesize(
                line["text"],
                voice=args.voice,
                speaker=speaker,
                emotion=line.get("emotion", "binhthuong"),
                rate=args.rate,
                guest_voice=guest_voice,
            )

        line_pcm = trim_line_silence(res.pcm)
        words = res.words
        if not words:
            try:
                words = transcribe_words(line_pcm, device=resolved_device)
            except Exception as exc:
                print(f"  ⚠ Alignment lỗi ({exc}) -> chia đều theo ký tự")
                words = []

        start = len(pcm) / 2 / SAMPLE_RATE
        pcm += line_pcm
        end = len(pcm) / 2 / SAMPLE_RATE
        line["start"], line["end"] = round(start, 3), round(end, 3)
        line["words"] = align_words(line["text"], words, start, end)
        pcm += gap

    mastered = master_audio(bytes(pcm))
    public = args.out
    public.mkdir(parents=True, exist_ok=True)
    with wave.open(str(public / "voice.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SAMPLE_RATE)
        w.writeframes(mastered)

    envelope, mouth = compute_envelope(mastered, fps=FPS)
    manifest = {
        "source": {
            "sha1": hashlib.sha1(args.script.read_bytes()).hexdigest(),
            "engine": active_engine_name,
            "voice": args.voice,
            "rate": args.rate,
            "refAudio": str(args.ref_audio) if args.ref_audio else None,
        },
        "hook": spec.get("hook"),
        "mood": spec.get("mood"),
        "music": spec.get("music"),
        "guest": spec.get("guest"),
        "fps": FPS,
        "duration": round(len(mastered) / 2 / SAMPLE_RATE, 3),
        "lines": lines,
        "envelope": envelope,
        "mouth": mouth,
    }
    (public / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False), encoding="utf-8")
    print(f"Xong ({active_engine_name}): {manifest['duration']}s, {len(lines)} câu -> {public}/voice.wav, manifest.json")


if __name__ == "__main__":
    main()
