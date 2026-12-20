---
name: ace-step-music-gen
description: "Generate local full-length music and instrumental backing tracks from prompts and lyrics using ACE-Step 1.5 (MIT). Covers uv setup, VRAM tiering (2B vs XL 4B DiT), Gradio UI/API launch, plus selection guidance for YuE (Apache-2.0) and Sonic Pi."
category: media
risk: safe
source: local-original
author: "Vie Agentic Skill contributors"
license: MIT
tags: ["ace-step", "music-generation", "ai-music", "soundtrack", "background-music", "yue", "sonic-pi", "lora"]
date_added: "2026-12-19"
---

# ACE-Step 1.5 — Local Music Generation Studio

This is an independently authored MIT runbook for generating complete songs, vocal tracks, and instrumental background music locally using **ACE-Step 1.5** (`ACE-Music/ACE-Step-1.5`, MIT License), plus routing notes for **YuE** and **Sonic Pi**.

---

## 1. Architecture & Requirements

ACE-Step 1.5 pairs a Language Model planner (which turns brief queries into structured song metadata, style tags, and lyrics) with a DiT decoder supporting **2B** and **XL (4B)** model families.

- **Python:** `3.11–3.12` (ROCm on Windows requires Python `3.12`).
- **Backends:** CUDA GPU recommended; also supports Apple Silicon MPS, AMD ROCm, Intel XPU, and CPU.
- **LoRA fine-tuning:** Supported via the Gradio UI (upstream notes ~8 songs in ~1 hour on a 12 GB RTX 3090).

---

## 2. Installing & Launching ACE-Step 1.5

Inside your cloned `ACE-Step-1.5` directory:

```bash
# 1. Install dependencies into the project environment
uv sync

# 2. Launch the Gradio UI (auto-downloads selected models on first run)
uv run acestep

# 3. Or launch the local REST API server
uv run acestep-api
```

Create a `.env` file in the repo root to persist custom model choices, ports, and runtime flags across updates. Windows and macOS portable archives are also linked from the upstream project README.

---

## 3. Model Selection by GPU VRAM (Upstream Guidance)

| Hardware / VRAM | Recommended DiT | Weight Footprint | Notes |
| :--- | :--- | :--- | :--- |
| **>= 24 GB VRAM** | XL `sft` (4B) or `xl-base` (extract/lego/complete) | ~9 GB weights (+ `acestep-5Hz-lm-4B` w/ `vllm`) | Best audio quality; fits without offloading |
| **12–23 GB VRAM** | XL (4B) with offloading, or 2B DiT | ~9 GB (XL) / ~4.7 GB (2B) | Gradio UI auto-selects offloading & quantization |
| **< 12 GB VRAM / MPS / CPU** | 2B DiT | ~4.7 GB weights | Faster iteration; let tier-aware UI defaults apply |

---

## 4. Companion Open-Source Music Engines

| Tool / Repo | License | When to Use |
| :--- | :--- | :--- |
| **ACE-Step 1.5** (`ACE-Music/ACE-Step-1.5`) | MIT | Fast default for commercial-grade local tracks, stems, and background beds |
| **YuE** (`multimodal-art-projection/YuE`) | Apache-2.0 | Lyrics-to-full-song generation with vocals and instruments (check upstream branch for v1 vs current) |
| **Sonic Pi** (`sonic-pi-net/sonic-pi`) | Custom / multi-form (check LICENSE) | Deterministic live-coded synth loops, algorithmic beats, and MIDI-driven cues |

---

## 5. Video Backing Track Checklist

1. **Request instrumental beds when voiceover is present:** Avoid competing lead vocals behind narration unless ducking aggressively.
2. **Match BPM and mood to pacing:** Upbeat tutorials (`100–120 BPM`), calm explainers (`75–95 BPM`), energetic shorts (`120–135 BPM`).
3. **Export dry WAV stem (`02_music.wav`):** Keep music separate from voiceover (`01_voice.wav`) and sound effects (`03_sfx.wav`) so `pedalboard-audio-mastering` and `ffmpeg-skill` can duck music cleanly beneath speech.
