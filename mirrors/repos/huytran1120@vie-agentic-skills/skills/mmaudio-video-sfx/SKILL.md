---
name: mmaudio-video-sfx
description: "Generate synchronized foley and sound effects matched to silent video clips using MMAudio (MIT, Sony Research). Covers PyTorch 2.5.1+ setup, large_44k_v2 (~6 GB VRAM in fp16), CLI invocation, prompt phrasing, and upstream failure modes."
category: media
risk: safe
source: local-original
author: "Vie Agentic Skill contributors"
license: MIT
tags: ["mmaudio", "sfx", "sound-effects", "foley", "video-to-audio", "ai-video", "audio-sync", "post-production"]
date_added: "2026-12-19"
---

# MMAudio — Synchronized Video-to-Audio Sound Effects

This is an independently authored MIT runbook for generating sound effects and foley synchronized to video motion using **MMAudio** (`hkchengrex/MMAudio`, MIT License, Sony Research Inc.).

---

## 1. Key Architecture Facts

- **Default model:** `large_44k_v2` (downloaded automatically on first run).
- **Memory footprint:** Roughly **6 GB GPU VRAM** in 16-bit inference mode per upstream measurements.
- **Visual timing encoders:** CLIP encodes frames resized to `384x384` at `8 FPS`, while Synchformer analyzes motion at `25 FPS` to align transient SFX with visual events.
- **Input requirement:** Best suited for short visual clips where clear physical sound sources are visible (footsteps, rain, typing, doors, engines, ocean waves).

---

## 2. Requirements & Installation

- Python `3.9+`
- PyTorch `2.5.1+` with matching `torchvision` and `torchaudio` (install PyTorch for your exact CUDA version **before** running `pip install -e .`)

```bash
# 1. Install PyTorch matching your CUDA toolkit (example: cu118 from upstream README)
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118 --upgrade

# 2. Optional if torchaudio needs FFmpeg < 7 in conda
conda install -c conda-forge 'ffmpeg<7'

# 3. Inside your cloned MMAudio workspace:
pip install -e .
```

Pretrained model weights are fetched automatically when running `demo.py` (with MD5 verification in `mmaudio/utils/download_utils.py`).

---

## 3. Running Video-to-Audio SFX

### CLI Mode

```bash
python demo.py \
  --duration=8 \
  --video=clips/scene_01.mp4 \
  --prompt "gentle rain hitting a glass window, distant thunder rumble"
```

### Interactive Gradio UI

```bash
python gradio_demo.py
```

---

## 4. Prompting Guide & Documented Failure Modes

Upstream README explicitly documents three known failure modes — plan your workflow around them:

1. **Unintelligible speech-like audio:** MMAudio may hallucinate muffled human voices if the prompt implies crowds or dialogue. Generate dialogue separately with `voxcpm-voice-design`, and keep MMAudio prompts strictly acoustic/environmental.
2. **Low-quality background music:** Do not ask MMAudio to compose soundtracks or songs. Use `ace-step-music-gen` for music beds and keep MMAudio strictly for foley/SFX.
3. **Unfamiliar/niche concepts:** Describe concrete physical acoustics rather than obscure labels (for example, describe `"heavy metallic clang and crisp mechanical switch"` instead of rare fictional weapon or product names).

### Practical Prompt Checklist

- Name the **surface and material** (`gravel`, `wet asphalt`, `wooden desk`, `ceramic mug`).
- Name the **environment/room** (`quiet studio room`, `echoing hallway`, `open forest`).
- Match `--duration` to your trimmed clip duration so cues align cleanly when laid onto the final timeline.
- Export or keep the generated SFX track as a standalone stem (`03_sfx.wav`) so you can duck or rebalance it in `pedalboard-audio-mastering` and `ffmpeg-skill`.
