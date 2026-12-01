# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy>=2"]
# ///
"""Tổng hợp nhạc nền lặp liền mạch theo Mood kể chuyện (mystery / curious / eerie / funny / mindblown).

    python tools/music/make_loop.py packages/video/public/music/mystery.mp3 --mood mystery
"""

import argparse
import json
import shutil
import subprocess
from pathlib import Path

import numpy as np

SR = 44100
MINOR = [0, 2, 3, 5, 7, 8, 10]
MAJOR = [0, 2, 4, 5, 7, 9, 11]

MOOD_PRESETS = {
    "mystery": {"bpm": 92, "root": 57, "scale": MINOR, "prog": [0, 5, 3, 4], "dark": True},
    "curious": {"bpm": 102, "root": 60, "scale": MAJOR, "prog": [0, 4, 5, 3], "dark": False},
    "eerie": {"bpm": 82, "root": 54, "scale": MINOR, "prog": [0, 1, 5, 4], "dark": True},
    "funny": {"bpm": 110, "root": 62, "scale": MAJOR, "prog": [0, 3, 4, 0], "dark": False},
    "mindblown": {"bpm": 106, "root": 55, "scale": MINOR, "prog": [0, 5, 6, 4], "dark": True},
}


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


def freq(midi: float) -> float:
    return 440.0 * 2 ** ((midi - 69) / 12)


def pluck(f: float, dur: float, dark: bool) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    decay = 4.5 if dark else 7.0
    env = np.exp(-t * decay) * (1 - np.exp(-t * 320))
    harm = 0.2 if dark else 0.35
    return (np.sin(2 * np.pi * f * t) + harm * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 14)) * env


def sub_bass(f: float, dur: float) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    env = np.exp(-t * 3.2) * (1 - np.exp(-t * 250))
    return (np.sin(2 * np.pi * f * t) + 0.2 * np.sin(2 * np.pi * f * 2 * t)) * env


def pad_chord(freqs: list[float], dur: float) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    env = np.sin(np.pi * t / dur) ** 0.6
    sig = sum(np.sin(2 * np.pi * f * t) for f in freqs) / max(1, len(freqs))
    return sig * env * 0.25


def add(buf: np.ndarray, sig: np.ndarray, at: float, gain: float) -> None:
    i = int(at * SR)
    end = min(len(buf), i + len(sig))
    if i < len(buf):
        buf[i:end] += sig[: end - i] * gain


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("out", type=Path)
    p.add_argument("--mood", default="mystery", choices=list(MOOD_PRESETS))
    p.add_argument("--bars", type=int, default=16)
    p.add_argument("--seed", type=int, default=1)
    args = p.parse_args()

    cfg = MOOD_PRESETS[args.mood]
    rng = np.random.default_rng(args.seed)
    bpm = cfg["bpm"]
    beat = 60.0 / bpm
    scale = cfg["scale"]
    root = cfg["root"]
    prog = cfg["prog"]
    dark = cfg["dark"]

    total = args.bars * 4 * beat
    left = np.zeros(int(SR * (total + 2)))
    right = np.zeros_like(left)
    pattern = rng.choice([0, 1, 2, 1, 2, 0, 2, 1], size=8)

    for bar in range(args.bars):
        degree = prog[bar % len(prog)]
        chord = [root + scale[(degree + k) % 7] + 12 * ((degree + k) // 7) for k in (0, 2, 4)]
        t0 = bar * 4 * beat
        bass_sig = sub_bass(freq(chord[0] - 24), beat * 2.2)
        add(left, bass_sig, t0, 0.55)
        add(right, bass_sig, t0, 0.55)

        if dark:
            pad = pad_chord([freq(c - 12) for c in chord], beat * 4.0)
            add(left, pad, t0, 0.45)
            add(right, pad, t0, 0.45)

        for step in range(8):
            if dark and step % 2 == 1 and bar % 2 == 0:
                continue
            note = chord[pattern[step]] + (12 if step == 6 and not dark else 0)
            pan = 0.5 + 0.25 * np.sin(step)
            sig = pluck(freq(note), beat * 1.1, dark)
            at = t0 + step * beat / 2
            add(left, sig, at, 0.26 * (1 - pan) * 2)
            add(right, sig, at, 0.26 * pan * 2)

    delay = int(beat * 0.75 * SR)
    for ch in (left, right):
        ch[delay:] += ch[:-delay] * 0.24
    n = int(total * SR)
    stereo = np.stack([left, right], axis=1)
    loop = stereo[:n].copy()
    loop[: len(stereo) - n] += stereo[n:]
    loop /= (np.abs(loop).max() or 1) / 0.78

    pcm = (loop * 32767).astype("<i2").tobytes()
    args.out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            find_ffmpeg(), "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
            "-codec:a", "libmp3lame", "-b:a", "160k", str(args.out),
        ],
        input=pcm,
        check=True,
    )
    beats = [round(i * beat, 5) for i in range(args.bars * 4)]
    downbeats = [round(bar * 4 * beat, 5) for bar in range(args.bars)]
    beats_path = args.out.with_suffix(".beats.json")
    beats_path.write_text(
        json.dumps(
            {
                "mood": args.mood,
                "bpm": bpm,
                "beatSec": round(beat, 5),
                "barSec": round(4 * beat, 5),
                "loopDurationSec": round(total, 5),
                "beats": beats,
                "downbeats": downbeats,
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"Xong ({args.mood}): {args.out} ({total:.1f}s) + {beats_path.name}")


if __name__ == "__main__":
    main()
