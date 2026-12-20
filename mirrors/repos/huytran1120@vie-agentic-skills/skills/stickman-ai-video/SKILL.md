---
name: stickman-ai-video
description: "Orchestrate an open-source Stickman and 2D AI video production workflow (SCRIPT -> STORYBOARD -> RIG/CODE RENDER -> VOICEOVER -> SFX -> FINAL MP4). Routes across 20 open-source stickman, motion-graphics, and 2D animation tools with verified license triage and zero-NPX VAS skill chaining."
category: video
risk: safe
source: local-original
author: "Vie Agentic Skill contributors"
license: MIT
tags: ["stickman", "stickman-video", "2d-animation", "faceless-video", "motion-canvas", "remotion", "manim", "ffmpeg", "ai-video"]
date_added: "2026-12-19"
---

# Stickman & 2D AI Video — Master Production Orchestrator

This is an independently authored MIT runbook for turning an AI coding agent into a reproducible stickman and 2D explainer video studio without paid cloud SaaS subscriptions.

---

## 1. End-to-End Production Pipeline

```text
TOPIC -> SCRIPT -> STORYBOARD APPROVAL -> 2D / CODE RENDER -> VOICEOVER -> CAPTIONS & SFX -> FINAL MP4
```

Combine these VAS skills using zero-NPX installs:

| Stage | VAS Skill | Role |
| :--- | :--- | :--- |
| **Director & Storyboard** | `stickman-video-director` | Beat sheet, scene approval gate, stickman camera & walk-cycle rules |
| **2D Rig & Keyframes** | `stickman-2d-rigging` | Pose rigs, IK limbs, onion-skinning, `.piv`/`.stk`/MP4/WebM workflows |
| **Animation Engine** | `2d-animation-engine-router` | Pick between Motion Canvas, Remotion, GSAP, Anime.js, Manim, Pencil2D, OpenToonz, Synfig |
| **Voiceover & Audio** | `voxcpm-voice-design`, `ai-audio-studio` | Free local narration (Kokoro-82M / VoxCPM2), music (ACE-Step 1.5), SFX (MMAudio) |
| **Captions & Muxing** | `faster-whisper`, `ffmpeg-skill` | Synced SRT/VTT captions, loudness normalization (`-14 LUFS`), final MP4 encode |

---

## 2. Verified 20-Repo Landscape & License Triage

Always verify upstream licenses before bundling third-party software into commercial pipelines:

| Group | Repo | Upstream License | Notes |
| :--- | :--- | :--- | :--- |
| Stickman AI Video | `doorlessai/stickman-video-director` | MIT | Automated faceless stickman director (multiple styles, script -> video) |
| Stickman AI Video | `krishnagoswami52/stickman-skill` | MIT | Code-rendered 2D/3D stickman film + free Kokoro voiceover |
| Stickman AI Video | `atharv01h/Stickman-Studio` | MIT | Offline Windows stickman & natural-language video studio |
| Stickman AI Video | `tahiep2012/Stickman-Video`, `XQMecho/huocairen-skill` | MIT | Community forks/variants of Stickman Video Director |
| Stickman AI Video | `i-amraj/free_stick_man_video_skill`, `white-shadow-hash/Stickmen` | No LICENSE file | Inspect before commercial reuse; do not copy verbatim |
| Stickman Tools | `blixvip/stick` | GPLv3 | Free Windows/Linux/web stick figure animator (MP4, GIF, PNG) |
| Stickman Tools | `filippocalippo/StykAnimate-App` | GPLv3 | Local stick animator with IK, layers, `.piv`/`.stk`, WebM/MP4 |
| Stickman Tools | `MvRicciutelli/SAM-Stickman-Animation-Maker` | All rights reserved | Proprietary/custom license; desktop tool only |
| Code Motion | `motion-canvas/motion-canvas` | MIT | TypeScript canvas animation (VAS skill: `motion-canvas`) |
| Code Motion | `remotion-dev/remotion` | Remotion License | React video rendering (VAS skill: `remotion-create`) |
| Code Motion | `greensock/GSAP` | Custom free license | JS timeline animation (VAS skill: `gsap`) |
| Code Motion | `juliangarnier/anime` | MIT | Lightweight JS/SVG animation (VAS skill: `animejs-animation`) |
| Code Motion | `ManimCommunity/manim` | MIT | Python math & explainer animation (VAS skill: `manim-composer`) |
| 2D Animation | `pencil2d/pencil` | GPLv2 (check repo) | Lightweight hand-drawn bitmap/vector 2D animation |
| 2D Animation | `opentoonz/opentoonz` | Modified BSD | Production 2D animation suite (Studio Ghibli heritage) |
| 2D Animation | `synfig/synfig` | GPLv3 | Vector tweening 2D animation without frame-by-frame redrawing |
| Video Production | `FFmpeg/FFmpeg` | LGPLv2.1 / GPL | Muxing, scaling, filters, loudness (VAS skill: `ffmpeg-skill`) |
| Video Production | `MvRicciutelli/frameweaver` | Unavailable / 404 | Repo not publicly accessible at audit time; verify availability first |

---

## 3. Install via VAS (Zero-NPX)

```bash
./vas install stickman-ai-video stickman-video-director stickman-2d-rigging \
  2d-animation-engine-router voxcpm-voice-design faster-whisper ffmpeg-skill \
  --target claude --mode link
```

Replace `--target claude` with `codex`, `antigravity`, `cursor`, `windsurf`, `cline`, `copilot`, or `workspace`.

---

## 4. Non-Negotiable Quality Gates

1. **Approve storyboard before rendering:** Lock script timing, camera shots, and scene count in Markdown/JSON before burning CPU/GPU render cycles.
2. **Generate voiceover before final cut:** Cut animation scene durations to match the real spoken audio duration (`01_voice.wav`) so dialogue never overflows a scene.
3. **Audit motion readability:** Check planted-foot contact, clean silhouette contrast (dark stroke on light canvas or crisp glow on dark canvas), and safe caption margins for 9:16 vertical exports.
