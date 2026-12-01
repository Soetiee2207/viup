from __future__ import annotations

from pathlib import Path

import numpy as np

from engines.base import SAMPLE_RATE, WordTiming, detect_device, strip_emotion_tags

_WHISPER_MODEL = None
_WHISPER_KEY: tuple[str, str] | None = None


def _norm(s: str) -> str:
    return "".join(c for c in s.lower() if c.isalnum())


def _get_model(model_size: str, device: str):
    global _WHISPER_MODEL, _WHISPER_KEY
    key = (model_size, device)
    if _WHISPER_MODEL is not None and _WHISPER_KEY == key:
        return _WHISPER_MODEL
    from faster_whisper import WhisperModel

    compute_type = "float16" if device == "cuda" else "int8"
    try:
        _WHISPER_MODEL = WhisperModel(model_size, device=device, compute_type=compute_type)
    except Exception:
        _WHISPER_MODEL = WhisperModel(model_size, device="cpu", compute_type="int8")
    _WHISPER_KEY = key
    return _WHISPER_MODEL


def _pcm_to_whisper_16k(pcm: bytes, sample_rate: int = SAMPLE_RATE) -> np.ndarray:
    """Chuyển s16le PCM -> float32 16kHz numpy array để truyền thẳng cho faster-whisper (tránh lỗi av.open)."""
    audio = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0
    if sample_rate == 16000 or audio.size == 0:
        return audio
    import soxr

    return np.ascontiguousarray(soxr.resample(audio, sample_rate, 16000), dtype=np.float32)


def transcribe_words(pcm: bytes, *, device: str = "auto", model_size: str = "small") -> list[WordTiming]:
    """Chạy faster-whisper (CUDA ưu tiên) để trích xuất mốc thời gian từng từ từ PCM."""
    resolved = detect_device(device)
    model = _get_model(model_size, resolved)
    audio_16k = _pcm_to_whisper_16k(pcm)
    segments, _ = model.transcribe(
        audio_16k,
        language="vi",
        word_timestamps=True,
        vad_filter=False,
    )
    words: list[WordTiming] = []
    for seg in segments:
        for w in seg.words or []:
            txt = (w.word or "").strip()
            if txt:
                words.append(
                    WordTiming(
                        text=txt,
                        start=float(w.start),
                        duration=max(0.04, float(w.end) - float(w.start)),
                    )
                )
    return words


def transcribe_text(audio_path: Path, *, device: str = "auto") -> str:
    """Tự nhận diện văn bản từ file ref_audio nếu người dùng không truyền ref_text."""
    from engines.base import load_pcm_from_file

    resolved = detect_device(device)
    model = _get_model("small", resolved)
    pcm = load_pcm_from_file(audio_path)
    audio_16k = _pcm_to_whisper_16k(pcm)
    segments, _ = model.transcribe(audio_16k, language="vi", vad_filter=True)
    return " ".join(seg.text.strip() for seg in segments if seg.text.strip()).strip()


def align_words(display_text: str, boundaries: list[WordTiming], offset: float, end: float) -> list[dict]:
    """Khớp mốc thời gian vào từng từ hiển thị (giữ nguyên dấu câu tiếng Việt)."""
    clean_display = strip_emotion_tags(display_text)
    tokens = clean_display.split()
    if not tokens:
        return []
    if not boundaries:
        total = sum(len(t) for t in tokens) or 1
        out, seen = [], 0
        for t in tokens:
            a = offset + (end - offset) * seen / total
            seen += len(t)
            out.append({"text": t, "start": round(a, 3), "end": round(offset + (end - offset) * seen / total, 3)})
        return out

    bchars: list[tuple[float, float]] = []
    for b in boundaries:
        bchars += [(b.start, b.start + b.duration)] * max(1, len(_norm(b.text)))
    tchars = sum(len(_norm(t)) for t in tokens) or 1
    scale = len(bchars) / tchars
    out, seen = [], 0
    for t in tokens:
        first = min(len(bchars) - 1, int(seen * scale))
        seen += len(_norm(t))
        last = max(first, min(len(bchars) - 1, int(seen * scale) - 1))
        out.append({
            "text": t,
            "start": round(offset + bchars[first][0], 3),
            "end": round(min(end, offset + bchars[last][1]), 3),
        })
    return out
