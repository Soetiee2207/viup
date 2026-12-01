from __future__ import annotations

import tempfile
from pathlib import Path

from .base import EngineResult, VoiceEngine, detect_device, load_pcm_from_file

DEFAULT_HOST_VOICE = "Thiện Minh"  # Nam · Bắc · Phong cách kể chuyện
GUEST_PRESETS = {
    "nu": "Ngọc Linh",
    "tram": "Thái Sơn",
    "be": "Đoan Trang",
}
EMOTION_PREFIX = {
    "vui": "",
    "ngacnhien": "",
    "buon": "[thở dài] ",
    "binhthuong": "",
}


class VieNeuEngine(VoiceEngine):
    """Engine mặc định tối ưu tiếng Việt (VieNeu-TTS v3 Turbo), tự chạy CUDA trên GPU NVIDIA."""

    name = "vieneu"

    def __init__(self, device: str = "auto") -> None:
        self.device = detect_device(device)
        self._tts = None

    def _get_tts(self):
        if self._tts is not None:
            return self._tts
        from vieneu import Vieneu

        self._tts = Vieneu(mode="v3turbo", device=self.device)
        return self._tts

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
        tts = self._get_tts()
        prompt_text = text.strip()
        if delivery and not prompt_text.startswith("["):
            prompt_text = f"{delivery.strip()} {prompt_text}"
        elif emotion in EMOTION_PREFIX and EMOTION_PREFIX[emotion] and "[" not in prompt_text:
            prompt_text = f"{EMOTION_PREFIX[emotion]}{prompt_text}"

        chosen_ref = str(ref_audio) if (ref_audio and ref_audio.exists() and speaker != "guest") else None
        chosen_voice = None
        if chosen_ref is None:
            if speaker == "guest":
                chosen_voice = GUEST_PRESETS.get(guest_voice or "nu", GUEST_PRESETS["nu"])
            elif voice and voice not in ("vieneu-default", "default"):
                chosen_voice = voice if tts.resolve_voice_name(voice) else DEFAULT_HOST_VOICE
            else:
                chosen_voice = DEFAULT_HOST_VOICE

        wav = tts.infer(
            text=prompt_text,
            ref_audio=chosen_ref,
            voice=chosen_voice,
            apply_watermark=False,
        )
        with tempfile.TemporaryDirectory() as tmp:
            out_wav = Path(tmp) / "vieneu.wav"
            tts.save(wav, str(out_wav))
            pcm = load_pcm_from_file(out_wav)
            return EngineResult(pcm=pcm, words=[])
