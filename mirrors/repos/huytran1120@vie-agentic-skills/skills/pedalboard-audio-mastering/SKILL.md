---
name: pedalboard-audio-mastering
description: "Apply studio-grade audio effects, compression, reverb, VST3/AU plugins, and O(1)-memory resampling in Python with Spotify Pedalboard (GPLv3). Pairs with Ultimate Vocal Remover (UVR6), Audacity, and FFmpeg for stem separation, cleanup, ducking, and loudness mastering."
category: media-processing
risk: safe
source: local-original
author: "Vie Agentic Skill contributors"
license: MIT
tags: ["pedalboard", "audio-mastering", "mixing", "stems", "uvr", "audacity", "ffmpeg", "compressor", "reverb", "loudnorm"]
date_added: "2026-12-19"
---

# Spotify Pedalboard — Stem Mixing & Mastering Runbook

This is an independently authored MIT runbook for programmatic voice cleanup, EQ/compression/reverb mastering, and final stem assembly using **Spotify Pedalboard** (`spotify/pedalboard`, GPLv3), alongside **UVR6**, **Audacity**, and **FFmpeg**.

> **License note:** `spotify/pedalboard` and `audacity/audacity` are licensed under **GPLv3**, and `Anjok07/ultimatevocalremovergui` (UVR6) uses its own custom license. Review those terms before embedding libraries inside closed-source commercial binaries.

---

## 1. Installing Pedalboard

Supports Python `3.10`–`3.15` on macOS (including Apple Silicon), Windows, and Linux (modern glibc `> 2.27` for most Linux VSTs):

```bash
pip install pedalboard
```

---

## 2. Voice Polish & Mastering Chain in Python

Pedalboard streams audio files with `O(1)` memory usage when resampling or processing long recordings:

```python
from pedalboard import (
    Compressor,
    Gain,
    HighpassFilter,
    Limiter,
    Pedalboard,
    Reverb,
)
from pedalboard.io import AudioFile


def master_voice_stem(input_wav: str, output_wav: str) -> None:
    board = Pedalboard([
        HighpassFilter(cutoff_frequency_hz=80.0),
        Compressor(threshold_db=-18.0, ratio=3.0, attack_ms=5.0, release_ms=80.0),
        Gain(gain_db=2.0),
        Reverb(room_size=0.12, damping=0.7, wet_level=0.05, dry_level=0.95),
        Limiter(threshold_db=-1.0, release_ms=100.0),
    ])

    with AudioFile(input_wav) as reader:
        with AudioFile(
            output_wav,
            "w",
            reader.samplerate,
            reader.num_channels,
        ) as writer:
            while reader.tell() < reader.frames:
                chunk = reader.read(reader.samplerate)
                effected = board(chunk, reader.samplerate, reset=False)
                writer.write(effected)
```

Note: `reset=False` preserves compressor/reverb state seamlessly across streamed chunks so there are no clicks at 1-second boundaries.

Pedalboard also supports loading third-party VST3/AU plugins via `load_plugin("/path/to/plugin.vst3")` when custom studio plugins are installed locally.

---

## 3. Companion Tools for Stems & Manual Edits

| Tool / Repo | Role in Final Mix | When to Use |
| :--- | :--- | :--- |
| **Ultimate Vocal Remover 6** (`Anjok07/ultimatevocalremovergui`) | AI stem separation (vocals, drums, bass, instrumental) | Clean vocals out of a mixed reference track or isolate music beds |
| **Audacity** (`audacity/audacity`) | Multi-track GUI editor, noise reduction, manual trims | Visually inspect waveforms, remove mouth clicks, splice room tone |
| **FFmpeg** (`ffmpeg-skill`) | Automated sidechain ducking & loudness normalization | Batch-mix voice + music + SFX stems and normalize output LUFS |

---

## 4. Final Loudness Targets & FFmpeg Verification

Mix `01_voice_master.wav`, `02_music.wav`, and `03_sfx.wav` with FFmpeg and normalize to platform loudness targets:

- **YouTube / Reels / TikTok / web video:** `-14 LUFS`, true peak `-1.0 dBTP`
- **Podcasts / spoken-word audio:** `-16 LUFS`, true peak `-1.5 dBTP`

```bash
# Mix voice (0 dB), music (-16 dB), and SFX (-8 dB) then normalize to -14 LUFS
ffmpeg -i 01_voice_master.wav -i 02_music.wav -i 03_sfx.wav \
  -filter_complex "[1:a]volume=0.16[bg];[2:a]volume=0.40[sfx];[0:a][bg][sfx]amix=inputs=3:duration=first:dropout_transition=2,loudnorm=I=-14:TP=-1.0:LRA=11[out]" \
  -map "[out]" -ar 48000 -c:a pcm_s16le final_mix.wav
```

Always check the resulting duration, peak level, and speech intelligibility on headphones and phone speakers before muxing back into the video.
