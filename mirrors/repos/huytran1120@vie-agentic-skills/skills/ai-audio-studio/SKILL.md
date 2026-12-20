---
name: ai-audio-studio
description: "Orchestrate a complete open-source local AI audio production studio (SCRIPT -> VOICE -> MUSIC -> SFX -> CAPTIONS -> FINAL MIX). Inspects hardware and VRAM first, then routes work to VoxCPM2, Kokoro-82M, faster-whisper, WhisperX, MMAudio, ACE-Step 1.5, Spotify Pedalboard, UVR6, Audacity, and FFmpeg using zero-NPX VAS installs."
category: voice-agents
risk: safe
source: local-original
author: "Vie Agentic Skill contributors"
license: MIT
tags: ["audio-studio", "voiceover", "tts", "music-generation", "sfx", "transcription", "mastering", "open-source-audio", "codex", "claude-code"]
date_added: "2026-12-19"
---

# AI Audio Studio — Open-Source Local Production Orchestrator

This is an independently authored MIT runbook for turning an AI coding agent into a local voice, speech, music, sound-effects, captioning, and mastering studio. It inspects the user's machine before installing anything and picks only the minimal compatible open-source tools needed for the job.

---

## 1. Pipeline Overview

```text
SCRIPT -> VOICE -> MUSIC -> SOUND EFFECTS -> CAPTIONS -> FINAL MIX
```

Start with the **4 core tools** unless the task specifically requires another engine:

| Stage | Primary Tool | VAS Skill | Fallback / Companion |
| :--- | :--- | :--- | :--- |
| **Voiceover / Design** | VoxCPM2 (`OpenBMB/VoxCPM`) | `voxcpm-voice-design` | Kokoro-82M (CPU / Apple Silicon) |
| **Music Generation** | ACE-Step 1.5 (`ACE-Music/ACE-Step-1.5`) | `ace-step-music-gen` | YuE, Sonic Pi |
| **Video Sound Effects** | MMAudio (`hkchengrex/MMAudio`) | `mmaudio-video-sfx` | Foley stems + Audacity |
| **Transcripts / Captions** | faster-whisper (`SYSTRAN/faster-whisper`) | `faster-whisper` | WhisperX (`whisperx-captions`) |
| **Mix & Master** | Spotify Pedalboard (`spotify/pedalboard`) | `pedalboard-audio-mastering` | UVR6, Audacity, `ffmpeg-skill` |

---

## 2. Step Zero: Inspect Hardware Before Installing

Never install multiple heavy PyTorch stacks blindly. Run a quick non-destructive check first:

```bash
python3 --version
ffmpeg -version 2>/dev/null | head -n 1 || echo "ffmpeg: missing"
command -v nvidia-smi >/dev/null && nvidia-smi --query-gpu=name,memory.total --format=csv,noheader || echo "nvidia-smi: none"
python3 - <<'PY'
import platform, shutil
print("OS:", platform.system(), platform.machine())
print("Free disk GB:", round(shutil.disk_usage(".").free / 1e9, 1))
PY
```

### Routing by Hardware Tier

| Hardware | Recommended Voice | Recommended Music | Recommended SFX | Recommended ASR |
| :--- | :--- | :--- | :--- | :--- |
| **NVIDIA GPU >= 24 GB VRAM** | VoxCPM2 | ACE-Step 1.5 XL (4B DiT) | MMAudio (`large_44k_v2`) | WhisperX / faster-whisper `large-v3` |
| **NVIDIA GPU 8–16 GB VRAM** | VoxCPM2 or F5-TTS | ACE-Step 1.5 2B DiT (or XL w/ offload) | MMAudio (`large_44k_v2`, ~6 GB fp16) | faster-whisper `medium`/`large-v3` or WhisperX |
| **Apple Silicon (M1–M4) / CPU** | Kokoro-82M (`PYTORCH_ENABLE_MPS_FALLBACK=1`) | ACE-Step 1.5 (MPS/CPU) or Sonic Pi | Offload or pre-recorded foley | faster-whisper (`compute_type="int8"`) |

---

## 3. Complete 20-Tool Reference & License Matrix

Check license obligations before shipping commercial audio products:

| Group | Tool / Repo | License (Upstream) | Best Fit |
| :--- | :--- | :--- | :--- |
| Voiceover & Design | `OpenBMB/VoxCPM` (VoxCPM2) | Apache-2.0 | 30-language TTS, voice design, cloning |
| Voiceover & Design | `2noise/ChatTTS` | AGPLv3 | Conversational dialogue with pauses |
| Voiceover & Design | `index-tts/index-tts` | Bilibili Model Use License | Reference cloning with emotion/speed control |
| Voiceover & Design | `QwenAudio/CosyVoice` | Apache-2.0 | Multilingual zero-shot cloning |
| Voiceover & Design | `nari-labs/dia` | Apache-2.0 | Natural two-speaker dialogue |
| Voiceover & Design | `hexgrad/kokoro` (Kokoro-82M) | Apache-2.0 | Lightweight 82M-param TTS (CPU/Mac friendly) |
| Voice Cloning | `RVC-Project/Retrieval-based-Voice-Conversion-WebUI` | MIT | Vocal timbre conversion & training |
| Voice Cloning | `myshell-ai/OpenVoice` | MIT | Instant voice cloning with tone/style control |
| Voice Cloning | `SWivid/F5-TTS` | MIT | Flow-matching cloning (CUDA/ROCm/XPU/CPU) |
| Transcripts & Captions | `openai/whisper` | MIT | Reference Whisper ASR baseline |
| Transcripts & Captions | `microsoft/VibeVoice` | MIT (research-only note) | 60-min single-pass ASR + diarization / TTS |
| Transcripts & Captions | `SYSTRAN/faster-whisper` | MIT | Fast CTranslate2 Whisper (no FFmpeg needed) |
| Transcripts & Captions | `m-bain/whisperX` | BSD-2-Clause | Forced word-level alignment + diarization |
| Music & SFX | `ACE-Music/ACE-Step-1.5` | MIT | Local full-song generation from prompt/lyrics |
| Music & SFX | `multimodal-art-projection/YuE` | Apache-2.0 | Lyrics-to-song with vocals & instruments |
| Music & SFX | `sonic-pi-net/sonic-pi` | Custom / multi-form (check LICENSE) | Live-coded music loops & performances |
| Music & SFX | `hkchengrex/MMAudio` | MIT | Synchronized video-to-audio sound effects |
| Stems, Mix & Master | `Anjok07/ultimatevocalremovergui` | Custom (UVR6) | Vocal/drum/bass/instrumental stem separation |
| Stems, Mix & Master | `audacity/audacity` | GPLv3 | Multi-track editing, noise reduction, export |
| Stems, Mix & Master | `spotify/pedalboard` | GPLv3 | Python studio effects (EQ, comp, reverb, VST3) |

---

## 4. Install Specialist Skills via VAS (Zero-NPX)

Install only the runbooks required for your active project:

```bash
./vas install ai-audio-studio --target codex --mode link
./vas install voxcpm-voice-design --target codex --mode link
./vas install faster-whisper --target codex --mode link
./vas install whisperx-captions --target codex --mode link
./vas install mmaudio-video-sfx --target codex --mode link
./vas install ace-step-music-gen --target codex --mode link
./vas install pedalboard-audio-mastering --target codex --mode link
./vas install ffmpeg-skill --target codex --mode link
```

Replace `--target codex` with `claude`, `antigravity`, `cursor`, `windsurf`, `cline`, `copilot`, or `workspace` as needed.

---

## 5. Standard Execution Checklist

1. **Confirm rights & consent:** Never clone a real person's voice without explicit permission. Flag AGPLv3, GPLv3, custom, and research-only tools before commercial distribution.
2. **Keep environments isolated:** Install PyTorch-heavy tools in separate `venv` or `uv` environments so CUDA/torchaudio versions do not conflict.
3. **Normalize intermediates:** Store generated stems as uncompressed WAV (`44.1 kHz` or `48 kHz`) in a project `audio/` folder (`01_voice.wav`, `02_music.wav`, `03_sfx.wav`).
4. **Caption after final voice timing:** Run `faster-whisper` or `whisperx` on the finalized voiceover stem rather than the mixed music track for cleaner timestamps.
5. **Master once at the end:** Apply EQ/compression/reverb via `pedalboard-audio-mastering`, duck music under speech, and verify final loudness (`-14 LUFS` web video / `-16 LUFS` podcast) with FFmpeg.
