---
name: whisperx-captions
description: "Run word-level forced phoneme alignment and multi-speaker diarization using WhisperX (BSD-2-Clause, faster-whisper backend). Includes triage against faster-whisper, OpenAI Whisper, and Microsoft VibeVoice-ASR for accurate synced subtitles and long-form meeting transcripts."
category: voice-agents
risk: safe
source: local-original
author: "Vie Agentic Skill contributors"
license: MIT
tags: ["whisperx", "diarization", "word-timestamps", "subtitles", "captions", "asr", "transcription", "faster-whisper", "vibevoice"]
date_added: "2026-12-19"
---

# WhisperX — Word-Level Alignment & Speaker Diarization

This is an independently authored MIT runbook for producing frame-accurate word timestamps and multi-speaker transcripts using **WhisperX** (`m-bain/whisperX`, BSD-2-Clause) and selecting the right open-source ASR backend.

---

## 1. Choosing the Right ASR Engine

| Engine / Repo | License | Strength | When to Pick |
| :--- | :--- | :--- | :--- |
| **`faster-whisper`** (`SYSTRAN/faster-whisper`) | MIT | Fast CTranslate2 inference, PyAV decoding (no FFmpeg required) | Default single-speaker narration & SRT/VTT (already in VAS: `./vas install faster-whisper`) |
| **WhisperX** (`m-bain/whisperX`) | BSD-2-Clause | Phoneme-based forced alignment + speaker diarization (`<8 GB` VRAM for `large-v2`, `beam_size=5`) | Kinetic word-by-word captions, podcasts, interviews |
| **OpenAI Whisper** (`openai/whisper`) | MIT | Reference multilingual ASR baseline | Simple compatibility checks or research baselines |
| **VibeVoice-ASR** (`microsoft/VibeVoice`) | MIT (note upstream research-only guidance) | Single-pass 60-minute audio with joint ASR, diarization, and timestamps (50+ languages) | Research / prototype long-form multi-speaker recordings |

---

## 2. Installing WhisperX

### Standard PyPI Install

```bash
pip install whisperx
```

For GPU acceleration on Linux/Windows, install CUDA toolkit 12.8 before installing WhisperX. Skip CUDA if running CPU-only.

### Optional Fast Alignment Extra (Numba JIT)

For long recordings or batch GPU pipelines, install the Numba-accelerated alignment extra:

```bash
pip install "whisperx[fast]"
```

System tooling note: `ffmpeg` is commonly required by audio pipelines using WhisperX / OpenAI Whisper.

---

## 3. CLI Usage & Speaker Diarization

### Basic Alignment

```bash
whisperx path/to/01_voice.wav
```

### Enabling Speaker Diarization

WhisperX speaker diarization requires a read-scoped **Hugging Face access token** passed securely via an environment variable (never hardcode tokens in scripts or commit them to Git):

```bash
export HF_TOKEN="your_hf_read_token"
whisperx path/to/interview.wav --diarize --hf_token "$HF_TOKEN"
```

---

## 4. Python Integration Skeleton (Post-Processing Word Timings)

Use this helper to validate and convert aligned JSON segments exported by WhisperX into clean SRT subtitles without relying on external dependencies:

```python
import json
from pathlib import Path


def format_srt_time(seconds: float) -> str:
    ms_total = max(0, int(round(seconds * 1000)))
    hrs, rem = divmod(ms_total, 3_600_000)
    mins, rem = divmod(rem, 60_000)
    secs, ms = divmod(rem, 1000)
    return f"{hrs:02d}:{mins:02d}:{secs:02d},{ms:03d}"


def whisperx_json_to_srt(json_path: str, srt_path: str) -> int:
    data = json.loads(Path(json_path).read_text(encoding="utf-8"))
    blocks = []
    for idx, seg in enumerate(data.get("segments", []), start=1):
        speaker = seg.get("speaker")
        text = seg.get("text", "").strip()
        if speaker:
            text = f"[{speaker}] {text}"
        start = format_srt_time(float(seg["start"]))
        end = format_srt_time(float(seg["end"]))
        blocks.append(f"{idx}\n{start} --> {end}\n{text}\n")
    Path(srt_path).write_text("\n".join(blocks), encoding="utf-8")
    return len(blocks)
```

---

## 5. Production Tips

1. **Transcribe dry voice stems:** Run WhisperX on `01_voice.wav` before adding background music or sound effects to maximize phoneme alignment precision.
2. **Use `faster-whisper` when you do not need diarization:** If you only have one narrator and want minimal dependencies (no system FFmpeg), switch to the existing VAS `faster-whisper` skill.
3. **Verify word alignment visually:** Inspect speaker labels and proper nouns (brand names, technical acronyms) before burning animated captions into video with Remotion (`remotion-captions`).
