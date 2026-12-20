---
name: 2d-animation-engine-router
description: "Choose the right open-source 2D motion or video animation engine for an AI agent project: Motion Canvas, Remotion, GSAP, Anime.js, Manim, Pencil2D, OpenToonz, Synfig, or FFmpeg—with license notes and zero-NPX VAS skill mappings."
category: video
risk: safe
source: local-original
author: "Vie Agentic Skill contributors"
license: MIT
tags: ["2d-animation", "motion-canvas", "remotion", "gsap", "animejs", "manim", "opentoonz", "synfig", "pencil2d", "video-router"]
date_added: "2026-12-19"
---

# 2D & Code-Driven Animation Engine Router

This is an independently authored MIT decision guide that helps AI coding agents pick the exact right animation engine—avoiding overkill React setups for simple SVGs or hand-drawing tools for data-driven explainers.

---

## 1. Code-First vs. GUI Studio Decision Matrix

| Need / Output | Best Engine | License | Existing VAS Skill |
| :--- | :--- | :--- | :--- |
| **TypeScript procedural diagrams & clean tech explainers** | **Motion Canvas** (`motion-canvas/motion-canvas`) | MIT | `motion-canvas` |
| **React component videos, SaaS demos, dynamic captions** | **Remotion** (`remotion-dev/remotion`) | Remotion License (check commercial tier) | `remotion-create`, `remotion-captions` |
| **Math, equations, algorithms (3Blue1Brown style)** | **Manim Community** (`ManimCommunity/manim`) | MIT | `manim-composer`, `manimce-best-practices` |
| **Web UI timelines, scroll storytelling, SVG morphs** | **GSAP** (`greensock/GSAP`) | Custom free license | `gsap` |
| **Lightweight JS/SVG micro-animations** | **Anime.js** (`juliangarnier/anime`) | MIT | `animejs-animation` |
| **Automated faceless stickman videos** | **Stickman Video Director** / Python + SVG + FFmpeg | MIT | `stickman-video-director` |
| **Manual stickman fights & `.piv`/`.stk` rigs** | **Stick** / **StykAnimate** | GPLv3 | `stickman-2d-rigging` |
| **Hand-drawn frame-by-frame / Studio 2D** | **Pencil2D** / **OpenToonz** / **Synfig Studio** | GPLv2 / Modified BSD / GPLv3 | `stickman-2d-rigging` |
| **Batch cutting, overlays, transcoding, loudness** | **FFmpeg** (`FFmpeg/FFmpeg`) | LGPLv2.1 / GPL | `ffmpeg-skill` |

---

## 2. Quick Selection Rules for AI Agents

1. **If the user wants automated daily videos from scripts or JSON data:** Pick **Remotion**, **Motion Canvas**, **Manim**, or **`stickman-video-director`** — never tell an agent to click inside a desktop GUI when code can render deterministically.
2. **If the output lives inside a web page (interactive, responsive):** Pick **GSAP** or **Anime.js**, not MP4 video renders.
3. **If the user wants expressive character acting or martial-arts stickman fights:** Use **StykAnimate** or **Stick** (or **OpenToonz** / **Synfig** for full 2D cartoons) and export transparent WebM/PNG sequences for FFmpeg finishing.
4. **Always check commercial licensing:** `Motion Canvas`, `Manim`, and `Anime.js` are MIT; `Remotion` has company-size commercial terms; `Synfig`, `Stick`, and `StykAnimate` are GPLv3.

---

## 3. Install the Matching VAS Skills (Zero-NPX)

```bash
# Code-first video stack
./vas install 2d-animation-engine-router motion-canvas remotion-create \
  manim-composer ffmpeg-skill --target codex --mode link

# Web motion stack
./vas install 2d-animation-engine-router gsap animejs-animation --target codex --mode link

# Stickman faceless stack
./vas install stickman-ai-video stickman-video-director stickman-2d-rigging \
  voxcpm-voice-design faster-whisper ffmpeg-skill --target codex --mode link
```
