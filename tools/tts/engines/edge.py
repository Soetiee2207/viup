from __future__ import annotations

import asyncio
import tempfile
from pathlib import Path

import edge_tts

from .base import EngineResult, VoiceEngine, WordTiming, load_pcm_from_file, strip_emotion_tags

RETRY_WAITS = [1, 2, 4, 8, 16, 30]
GUEST_VOICES = {
    "nu": ("vi-VN-HoaiMyNeural", "+12%", "+0Hz"),
    "be": ("vi-VN-HoaiMyNeural", "+18%", "+35Hz"),
    "tram": ("vi-VN-NamMinhNeural", "+6%", "-28Hz"),
}


async def _synth_edge(text: str, voice: str, rate: str, pitch: str) -> EngineResult:
    with tempfile.TemporaryDirectory() as tmp:
        mp3 = Path(tmp) / "line.mp3"
        for attempt in range(1, len(RETRY_WAITS) + 2):
            try:
                words: list[WordTiming] = []
                with open(mp3, "wb") as f:
                    async for chunk in edge_tts.Communicate(
                        text, voice, rate=rate, pitch=pitch, boundary="WordBoundary"
                    ).stream():
                        if chunk["type"] == "audio":
                            f.write(chunk["data"])
                        elif chunk["type"] == "WordBoundary":
                            words.append(
                                WordTiming(
                                    text=chunk["text"],
                                    start=chunk["offset"] / 1e7,
                                    duration=chunk["duration"] / 1e7,
                                )
                            )
                break
            except edge_tts.exceptions.NoAudioReceived:
                if attempt > len(RETRY_WAITS):
                    raise
                await asyncio.sleep(RETRY_WAITS[attempt - 1])
        pcm = load_pcm_from_file(mp3)
        return EngineResult(pcm=pcm, words=words)


class EdgeEngine(VoiceEngine):
    name = "edge"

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
        clean = strip_emotion_tags(text)
        target_voice = voice if voice.startswith("vi-VN-") else "vi-VN-NamMinhNeural"
        target_rate = rate
        pitch = "+0Hz"
        if speaker == "guest":
            target_voice, target_rate, pitch = GUEST_VOICES.get(guest_voice or "nu", GUEST_VOICES["nu"])
        elif emotion == "ngacnhien":
            pitch = "+6Hz"
        elif emotion == "buon":
            pitch = "-6Hz"
        return asyncio.run(_synth_edge(clean, target_voice, target_rate, pitch))
