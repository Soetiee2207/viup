from __future__ import annotations

import os
import re
import shutil
import subprocess
from dataclasses import dataclass, field
from pathlib import Path

SAMPLE_RATE = 24000
EMOTION_TAG_RE = re.compile(r"\[(?:cười|cuoi|thở dài|tho dai|hắng giọng|hang giong|ngạc nhiên|thì thầm|thi tham|hào hứng|nghiêm túc)\]", re.IGNORECASE)


def find_ffmpeg() -> str:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    winget_links = Path.home() / "AppData/Local/Microsoft/WinGet/Links/ffmpeg.exe"
    if winget_links.exists():
        return str(winget_links)
    winget_pkgs = Path.home() / "AppData/Local/Microsoft/WinGet/Packages"
    if winget_pkgs.exists():
        for match in winget_pkgs.glob("Gyan.FFmpeg*/**/ffmpeg.exe"):
            return str(match)
    return "ffmpeg"


def detect_device(requested: str = "auto") -> str:
    if requested in ("cuda", "cpu"):
        return requested
    try:
        import torch

        if torch.cuda.is_available():
            return "cuda"
    except Exception:
        pass
    return "cpu"


def strip_emotion_tags(text: str) -> str:
    cleaned = EMOTION_TAG_RE.sub("", text)
    return re.sub(r"\s+", " ", cleaned).strip()


def load_pcm_from_file(audio_path: Path, sample_rate: int = SAMPLE_RATE) -> bytes:
    ffmpeg = find_ffmpeg()
    res = subprocess.run(
        [
            ffmpeg,
            "-v",
            "error",
            "-i",
            str(audio_path),
            "-f",
            "s16le",
            "-ac",
            "1",
            "-ar",
            str(sample_rate),
            "-",
        ],
        check=True,
        capture_output=True,
    )
    return res.stdout


def pcm_to_wav_bytes(pcm: bytes, sample_rate: int = SAMPLE_RATE) -> bytes:
    import io
    import wave

    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sample_rate)
        w.writeframes(pcm)
    return buf.getvalue()


@dataclass
class WordTiming:
    text: str
    start: float
    duration: float


@dataclass
class EngineResult:
    pcm: bytes
    words: list[WordTiming] = field(default_factory=list)


class VoiceEngine:
    name: str = "base"

    def synthesize(
        self,
        text: str,
        *,
        voice: str,
        speaker: str = "crab",
        emotion: str = "binhthuong",
        delivery: str | None = None,
        rate: str = "+12%",
        guest_voice: str | None = None,
        ref_audio: Path | None = None,
        ref_text: str | None = None,
    ) -> EngineResult:
        raise NotImplementedError
