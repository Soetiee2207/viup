# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy>=2"]
# ///
"""Tổng hợp 10 hiệu ứng âm thanh (SFX) bằng code -> MP3 (không dính bản quyền).

    python tools/music/make_sfx.py packages/video/public/sfx
"""

import argparse
import shutil
import subprocess
from pathlib import Path

import numpy as np

SR = 44100
rng = np.random.default_rng(7)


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


def t_axis(dur: float) -> np.ndarray:
    return np.arange(int(SR * dur)) / SR


def sweep(f0: float, f1: float, dur: float, curve: float = 1.0) -> np.ndarray:
    t = t_axis(dur)
    f = f0 + (f1 - f0) * (t / dur) ** curve
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def lowpass(x: np.ndarray, cutoff: np.ndarray | float) -> np.ndarray:
    cutoff = np.broadcast_to(np.asarray(cutoff, dtype=float), x.shape)
    a = 1 - np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, (v, k) in enumerate(zip(x, a)):
        acc += k * (v - acc)
        y[i] = acc
    return y


def whoosh() -> np.ndarray:
    dur = 0.42
    t = t_axis(dur)
    env = np.sin(np.pi * (t / dur) ** 0.7) ** 2
    cutoff = 300 + 3500 * np.sin(np.pi * t / dur) ** 2
    return lowpass(rng.standard_normal(len(t)), cutoff) * env * 3


def pop() -> np.ndarray:
    dur = 0.12
    t = t_axis(dur)
    return sweep(920, 240, dur, 0.5) * np.exp(-t * 40) * (1 - np.exp(-t * 3000))


def boing() -> np.ndarray:
    dur = 0.55
    t = t_axis(dur)
    f = 220 * (1 + 0.35 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 5)) * (1 + 0.6 * np.exp(-t * 12))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5) * (1 - np.exp(-t * 800)) * 0.8


def ding() -> np.ndarray:
    dur = 0.9
    t = t_axis(dur)
    f = 1568
    tone = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
    return tone * np.exp(-t * 4.5) * (1 - np.exp(-t * 2000)) * 0.5


def scratch() -> np.ndarray:
    parts = []
    for dur, f0, f1 in [(0.12, 400, 2600), (0.18, 2400, 300)]:
        t = t_axis(dur)
        noise = rng.standard_normal(len(t))
        cutoff = f0 + (f1 - f0) * t / dur
        band = lowpass(noise, cutoff) - lowpass(noise, cutoff * 0.4)
        tone = sweep(f0 / 4, f1 / 4, dur) * 0.4
        parts.append((band * 3 + tone) * np.sin(np.pi * t / dur))
    return np.concatenate(parts)


def vine_boom() -> np.ndarray:
    dur = 1.25
    t = t_axis(dur)
    sub = sweep(110, 36, dur, 0.35) * np.exp(-t * 2.8) * (1 - np.exp(-t * 350))
    punch = lowpass(rng.standard_normal(len(t)), 240) * np.exp(-t * 18) * 0.8
    return np.tanh((sub * 1.4 + punch) * 1.5)


def riser() -> np.ndarray:
    dur = 1.1
    t = t_axis(dur)
    env = (t / dur) ** 1.8
    cutoff = 250 + 4800 * (t / dur) ** 2
    noise = lowpass(rng.standard_normal(len(t)), cutoff) * 2.5
    tone = sweep(140, 880, dur, 1.8) * 0.4
    return (noise + tone) * env * np.sin(np.pi * (t / dur) ** 0.5)


def glitch() -> np.ndarray:
    dur = 0.28
    t = t_axis(dur)
    bits = np.sign(np.sin(2 * np.pi * (320 + 900 * ((t * 45).astype(int) % 4)) * t))
    burst = rng.standard_normal(len(t)) * (((t * 30).astype(int) % 2) * 0.9 + 0.1)
    return (bits * 0.4 + burst * 0.6) * np.exp(-t * 6)


def typing() -> np.ndarray:
    dur = 0.55
    buf = np.zeros(int(SR * dur))
    clicks = [0.02, 0.11, 0.19, 0.29, 0.37, 0.46]
    t_click = t_axis(0.03)
    click_sig = (rng.standard_normal(len(t_click)) * 0.6 + sweep(1800, 600, 0.03) * 0.5) * np.exp(-t_click * 140)
    for c in clicks:
        i = int(c * SR)
        buf[i : i + len(click_sig)] += click_sig
    return buf


def record_scratch() -> np.ndarray:
    dur = 0.36
    t = t_axis(dur)
    mod = np.sin(2 * np.pi * 16 * t)
    sig = np.sin(2 * np.pi * np.cumsum(380 + 520 * mod) / SR)
    return sig * (1 - t / dur) * 0.9


def sub_drop() -> np.ndarray:
    dur = 1.45
    t = t_axis(dur)
    sub = sweep(96, 28, dur, 0.42) * np.exp(-t * 2.1) * (1 - np.exp(-t * 260))
    air = lowpass(rng.standard_normal(len(t)), 190) * np.exp(-t * 10) * 0.45
    return np.tanh((sub * 1.35 + air) * 1.4)


def shutter() -> np.ndarray:
    dur = 0.16
    t = t_axis(dur)
    click1 = (lowpass(rng.standard_normal(len(t)), 4200) - lowpass(rng.standard_normal(len(t)), 900)) * np.exp(-t * 95)
    t2 = np.maximum(0.0, t - 0.045)
    mask2 = (t >= 0.045).astype(float)
    click2 = sweep(1600, 520, dur, 0.6) * np.exp(-t2 * 110) * mask2 * 0.55
    return click1 * 1.8 + click2


def tick() -> np.ndarray:
    dur = 0.06
    t = t_axis(dur)
    body = sweep(2400, 750, dur, 0.5) * np.exp(-t * 165) * (1 - np.exp(-t * 3200))
    return body * 0.85


def radar_ping() -> np.ndarray:
    dur = 0.85
    t = t_axis(dur)
    ping = np.sin(2 * np.pi * 1320 * t) + 0.3 * np.sin(2 * np.pi * 2640 * t) * np.exp(-t * 8)
    return ping * np.exp(-t * 4.2) * (1 - np.exp(-t * 1800)) * 0.65


def paper_slide() -> np.ndarray:
    dur = 0.34
    t = t_axis(dur)
    noise = rng.standard_normal(len(t))
    band = lowpass(noise, 3400) - lowpass(noise, 700)
    env = np.sin(np.pi * (t / dur) ** 0.75) ** 1.5
    return band * env * 2.6


def whoosh_soft() -> np.ndarray:
    dur = 0.38
    t = t_axis(dur)
    env = np.sin(np.pi * t / dur) ** 2
    cutoff = 240 + 1800 * np.sin(np.pi * t / dur) ** 1.8
    return lowpass(rng.standard_normal(len(t)), cutoff) * env * 2.2


SOUNDS = {
    "whoosh": whoosh,
    "whoosh-soft": whoosh_soft,
    "pop": pop,
    "boing": boing,
    "ding": ding,
    "scratch": scratch,
    "vine-boom": vine_boom,
    "sub-drop": sub_drop,
    "riser": riser,
    "glitch": glitch,
    "typing": typing,
    "record-scratch": record_scratch,
    "shutter": shutter,
    "tick": tick,
    "radar-ping": radar_ping,
    "paper-slide": paper_slide,
}


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("out", type=Path, help="thư mục ghi <tên>.mp3")
    args = p.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    ffmpeg = find_ffmpeg()
    for name, make in SOUNDS.items():
        x = make()
        x = x / (np.abs(x).max() or 1) * 0.89
        pcm = (x * 32767).astype("<i2").tobytes()
        subprocess.run(
            [
                ffmpeg, "-v", "error", "-y", "-f", "s16le", "-ac", "1", "-ar", str(SR), "-i", "-",
                "-c:a", "libmp3lame", "-b:a", "128k", str(args.out / f"{name}.mp3"),
            ],
            input=pcm,
            check=True,
        )
    print(f"Đã tạo {len(SOUNDS)} SFX -> {args.out}/")


if __name__ == "__main__":
    main()
