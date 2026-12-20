---
name: voxcpm-voice-design
description: "Design voices from text descriptions, generate 30-language multilingual speech, and run controllable voice cloning with VoxCPM2 (Apache-2.0). Includes lightweight Kokoro-82M fallback for CPU and Apple Silicon, plus routing for CosyVoice, Dia, F5-TTS, OpenVoice, ChatTTS, IndexTTS, and RVC."
category: voice-agents
risk: safe
source: local-original
author: "Vie Agentic Skill contributors"
license: MIT
tags: ["voxcpm2", "kokoro", "tts", "voice-design", "voice-cloning", "multilingual-speech", "f5-tts", "cosyvoice", "dia", "voiceover"]
date_added: "2026-12-19"
---

# VoxCPM2 & Open-Source Voice Design / TTS

This is an independently authored MIT runbook for generating natural voiceovers, designing synthetic voices from text prompts, and cloning voices with explicit consent using open-source models.

---

## 1. Primary Engine: VoxCPM2 (`OpenBMB/VoxCPM`, Apache-2.0)

VoxCPM2 is a **2B-parameter**, tokenizer-free multilingual TTS model supporting **30 languages**, creative voice design, controllable cloning (style guidance with reference audio), and ultimate cloning (reference audio + transcript continuation).

### Requirements & Install

- Python `>= 3.10` and `< 3.13`
- PyTorch `>= 2.5.0`
- CUDA `>= 12.0` recommended for fast generation

```bash
pip install voxcpm soundfile
```

### Python Quickstart

```python
from voxcpm import VoxCPM
import soundfile as sf

model = VoxCPM.from_pretrained("OpenBMB/VoxCPM2")
wav = model.generate(
    text="Welcome to the local open-source audio studio.",
)
sf.write("01_voice.wav", wav, model.tts_model.sample_rate)
```

For offline or pre-downloaded checkpoints, point `from_pretrained` at your local directory (for example `"./pretrained_models/VoxCPM2"` with `load_denoiser=False` if you already cleaned the reference clip).

---

## 2. Lightweight Fallback: Kokoro-82M (`hexgrad/kokoro`, Apache-2.0)

When running on CPU, older laptops, or Apple Silicon Macs without CUDA, use **Kokoro-82M** (82 million parameters).

### Install

```bash
pip install "kokoro>=0.9.4" soundfile
# System dependency for English OOD fallback and several languages:
# Ubuntu/Debian: sudo apt-get install -y espeak-ng
# macOS:         brew install espeak-ng
```

### Python Quickstart (CPU or macOS MPS)

```python
from kokoro import KPipeline
import soundfile as sf

pipeline = KPipeline(lang_code="a")  # 'a' US English; 'j' requires misaki[ja], 'z' requires misaki[zh]
generator = pipeline(
    "Generate crisp narration locally without external API calls.",
    voice="af_heart",
)
for idx, (_, _, audio) in enumerate(generator):
    sf.write(f"kokoro_{idx}.wav", audio, 24000)
```

On Apple Silicon (M1–M4), enable MPS fallback when running your script:

```bash
PYTORCH_ENABLE_MPS_FALLBACK=1 python generate_voice.py
```

---

## 3. Sibling Voice & Cloning Tool Selection

Use this matrix when the project calls for a specialized voice capability:

| Tool / Repo | License | Best Use Case | Install / Notes |
| :--- | :--- | :--- | :--- |
| **VoxCPM2** (`OpenBMB/VoxCPM`) | Apache-2.0 | 30-language TTS, voice design, cloning | `pip install voxcpm` (CUDA >= 12.0) |
| **Kokoro-82M** (`hexgrad/kokoro`) | Apache-2.0 | Fast, tiny 82M narration on CPU / Mac | `pip install "kokoro>=0.9.4" soundfile` + `espeak-ng` |
| **F5-TTS** (`SWivid/F5-TTS`) | MIT | Flow-matching cloning on CUDA / ROCm / XPU / CPU | `pip install f5-tts` (also offers Docker image `ghcr.io/swivid/f5-tts`) |
| **CosyVoice** (`QwenAudio/CosyVoice`) | Apache-2.0 | Multilingual LLM-based zero-shot cloning | Follow upstream repo setup (CosyVoice 3.0) |
| **Dia** (`nari-labs/dia`) | Apache-2.0 | Expressive two-speaker dialogue tracks | Ideal for scripted host/guest exchanges |
| **OpenVoice** (`myshell-ai/OpenVoice`) | MIT | Instant cloning with style & tone control | Good when decoupling tone color from base TTS |
| **ChatTTS** (`2noise/ChatTTS`) | AGPLv3 | Conversational speech with natural pauses | Review AGPLv3 obligations before SaaS deployment |
| **IndexTTS** (`index-tts/index-tts`) | Bilibili Model Use License | Reference cloning with emotion/speed control | Review custom model license before commercial use |
| **RVC** (`RVC-Project/...`) | MIT | Vocal timbre conversion on existing recordings | Train or apply conversion models on clean dry vocals |

---

## 4. Production Best Practices

1. **Always write clean punctuation:** Commas, periods, and short paragraphs control pacing far better than giant run-on sentences.
2. **Dry reference audio:** For voice cloning, use a noise-free, single-speaker mono clip without background music or heavy reverb.
3. **Consent & disclosure:** Clone voices only with explicit authorization from the speaker, and disclose synthetic narration where platform or legal policies require it.
4. **Separate stems:** Save each scene or sentence as `01_voice_seg01.wav`, `01_voice_seg02.wav` so retakes never force regenerating the whole script.
