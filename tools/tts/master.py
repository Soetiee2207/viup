from __future__ import annotations

import array
import math
import subprocess

from engines.base import SAMPLE_RATE, find_ffmpeg

TIKTOK_GAP_SECONDS = 0.14


def trim_line_silence(pcm: bytes, sample_rate: int = SAMPLE_RATE) -> bytes:
    """Cắt nhẹ khoảng lặng đầu/cuối mỗi câu để nhịp TikTok dứt khoát."""
    if len(pcm) < sample_rate // 5:
        return pcm
    ffmpeg = find_ffmpeg()
    fmt = ["-f", "s16le", "-ac", "1", "-ar", str(sample_rate)]
    af = (
        "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB,"
        "areverse,silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB,areverse"
    )
    res = subprocess.run(
        [ffmpeg, "-v", "error", *fmt, "-i", "-", "-af", af, *fmt, "-"],
        input=pcm,
        check=True,
        capture_output=True,
    )
    return res.stdout if len(res.stdout) > sample_rate // 10 else pcm


def master_audio(pcm: bytes, sample_rate: int = SAMPLE_RATE) -> bytes:
    """Audio mastering kiểu TikTok podcast: lọc ồn trầm, EQ ấm giọng, nén nhẹ, chuẩn hóa -14 LUFS."""
    ffmpeg = find_ffmpeg()
    fmt = ["-f", "s16le", "-ac", "1", "-ar", str(sample_rate)]
    af = (
        "highpass=f=80,"
        "equalizer=f=190:t=q:w=1.2:g=2.0,"
        "equalizer=f=3200:t=q:w=1.5:g=1.5,"
        "acompressor=threshold=-18dB:ratio=3:attack=10:release=120:makeup=2,"
        "loudnorm=I=-14:TP=-1.5:LRA=11"
    )
    out = subprocess.run(
        [ffmpeg, "-v", "error", *fmt, "-i", "-", "-af", af, *fmt, "-"],
        input=pcm,
        check=True,
        capture_output=True,
    ).stdout
    return out[: len(pcm)].ljust(len(pcm), b"\x00")


def compute_envelope(pcm: bytes, fps: int = 30, sample_rate: int = SAMPLE_RATE) -> tuple[list[float], list[str]]:
    """Độ to RMS mượt theo từng frame (0..1) + cấp độ mở miệng cho nhân vật 2D SVG Rig."""
    samples = array.array("h", pcm)
    per_frame = max(1, sample_rate // fps)
    raw: list[float] = []
    for i in range(0, len(samples), per_frame):
        chunk = samples[i : i + per_frame]
        raw.append(math.sqrt(sum(s * s for s in chunk) / len(chunk)) if chunk else 0.0)
    if not raw:
        return [], []
    peak = sorted(raw)[int(len(raw) * 0.95)] or 1.0
    norm = [min(1.0, v / peak) for v in raw]
    # Làm mượt 3-tap để miệng không bị giật
    smoothed: list[float] = []
    for i, v in enumerate(norm):
        prev_v = norm[i - 1] if i > 0 else v
        next_v = norm[i + 1] if i + 1 < len(norm) else v
        val = round((prev_v + 2 * v + next_v) / 4, 3)
        smoothed.append(val)
    mouth = [
        "closed" if v < 0.08 else "small" if v < 0.28 else "medium" if v < 0.58 else "wide"
        for v in smoothed
    ]
    return smoothed, mouth
