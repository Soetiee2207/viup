from __future__ import annotations

import os
import tempfile
from pathlib import Path

from .base import EngineResult, VoiceEngine, detect_device, load_pcm_from_file, strip_emotion_tags

DEFAULT_HF_REPO = os.environ.get("F5_VN_REPO", "hynt/F5-TTS-Vietnamese-ViVoice")


class F5VnEngine(VoiceEngine):
    """Voice Cloning tiếng Việt chất lượng cao trên GPU NVIDIA bằng F5-TTS-Vietnamese."""

    name = "f5"

    def __init__(self, device: str = "auto") -> None:
        self.device = detect_device(device)
        self._model = None

    def _get_model(self):
        if self._model is not None:
            return self._model
        from f5_tts.api import F5TTS
        from huggingface_hub import snapshot_download

        local_dir = Path(__file__).resolve().parents[3] / "assets" / "models" / "f5-vn"
        if not (local_dir / "model_last.pt").exists() and not any(local_dir.glob("*.safetensors")):
            local_dir.mkdir(parents=True, exist_ok=True)
            snapshot_download(repo_id=DEFAULT_HF_REPO, local_dir=str(local_dir))

        ckpt = next(
            (
                p
                for p in [
                    local_dir / "model_last.pt",
                    local_dir / "model_1200000.pt",
                    *sorted(local_dir.glob("*.safetensors")),
                    *sorted(local_dir.glob("*.pt")),
                ]
                if p.exists()
            ),
            None,
        )
        vocab = next(
            (p for p in [local_dir / "vocab.txt", local_dir / "config.json"] if p.exists()),
            None,
        )
        if ckpt is None:
            raise RuntimeError(f"Không tìm thấy checkpoint F5-TTS trong {local_dir}")

        kwargs: dict = {"ckpt_file": str(ckpt), "device": self.device}
        if vocab and vocab.name == "vocab.txt":
            kwargs["vocab_file"] = str(vocab)
        self._model = F5TTS(**kwargs)
        return self._model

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
        if not ref_audio or not ref_audio.exists():
            raise RuntimeError("Engine f5 yêu cầu file giọng mẫu --ref-audio (5–12s .wav/.mp3 trong assets/voices/)")

        resolved_ref_text = (ref_text or "").strip()
        if not resolved_ref_text:
            txt_sidecar = ref_audio.with_suffix(".txt")
            if txt_sidecar.exists():
                resolved_ref_text = txt_sidecar.read_text(encoding="utf-8").strip()
            else:
                from align import transcribe_text

                resolved_ref_text = transcribe_text(ref_audio, device=self.device)

        tts = self._get_model()
        clean = strip_emotion_tags(text)
        with tempfile.TemporaryDirectory() as tmp:
            out_wav = Path(tmp) / "f5.wav"
            tts.infer(
                ref_file=str(ref_audio),
                ref_text=resolved_ref_text,
                gen_text=clean,
                file_wave=str(out_wav),
            )
            pcm = load_pcm_from_file(out_wav)
            return EngineResult(pcm=pcm, words=[])
