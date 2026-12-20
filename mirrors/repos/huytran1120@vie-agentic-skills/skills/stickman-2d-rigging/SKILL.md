---
name: stickman-2d-rigging
description: "Guide stick-figure rigging, IK limb posing, onion-skinning, and traditional 2D frame animation workflows using open-source tools: Stick, StykAnimate (.piv/.stk), Pencil2D, OpenToonz, and Synfig Studio, with clean MP4/WebM/PNG-sequence export."
category: media
risk: safe
source: local-original
author: "Vie Agentic Skill contributors"
license: MIT
tags: ["stickman-rigging", "stykanimate", "stick", "pencil2d", "opentoonz", "synfig", "2d-animation", "ik", "keyframes"]
date_added: "2026-12-19"
---

# Stickman & 2D Character Rigging — Open-Source Animator Guide

This is an independently authored MIT runbook for choosing and operating free, local 2D stick-figure and character animation tools when hand-posed acting, fight choreography, or expressive timing beats purely programmatic animation.

---

## 1. Tool Selection Matrix

| Tool | Upstream License | Platform | Core Strength | Export Formats |
| :--- | :--- | :--- | :--- | :--- |
| **Stick** (`blixvip/stick`) | GPLv3 | Windows, Linux, Web | Fast stick-figure posing, keyframes, drawing overlay | MP4, GIF, PNG |
| **StykAnimate** (`filippocalippo/StykAnimate-App`) | GPLv3 | Windows, Linux, Web | Fixed-length joints, IK arms/legs, Simple + Advanced timeline, `.piv`/`.stk` & Stick Nodes compatibility, particles | MP4, WebM (alpha), GIF, APNG, PNG/JPEG/SVG, `.piv`/`.stk` |
| **Pencil2D** (`pencil2d/pencil`) | GPLv2 | Windows, macOS, Linux, FreeBSD | Lightweight traditional hand-drawn raster + vector animation | Image sequence, MP4, GIF |
| **OpenToonz** (`opentoonz/opentoonz`) | Modified BSD | Windows, macOS, Linux | Studio-grade 2D animation (Toonz Studio Ghibli heritage), vector/raster levels, FX schematic | Image sequence, MP4 (via FFmpeg) |
| **Synfig Studio** (`synfig/synfig`) | GPLv3 | Windows, macOS, Linux | Vector tweening, bone rigs, cutouts without redrawing every frame | Image sequence, MP4, GIF |

---

## 2. Stick-Figure Rigging Best Practices

1. **Lock segment lengths:** Use fixed-length bones for upper/lower arms and legs so proportions stay stable during rapid movement.
2. **Use IK for feet and hands:** Enable Inverse Kinematics on legs when characters walk, jump, or land so feet stay planted on the floor without manual counter-animation.
3. **Animate on 2s (`12–15 FPS`) for hand-drawn punch, or `24–30 FPS` for smooth tweened explainers:** Use onion-skinning (`2–3` frames before/after) to check spacing and arcs.
4. **Follow anticipation -> action -> follow-through:** Before a punch, jump, or point gesture, add 2–4 frames moving in the opposite direction so the motion reads clearly at small mobile sizes.

---

## 3. Clean Handoff to Video Compositing

Export character layers with transparency whenever you plan to combine hand-animated stickmen with code-generated charts or captions:

- **Preferred interchange:** WebM with alpha channel (VP9 `yuva420p`) or numbered PNG sequences (`frames/char_%05d.png`).
- **Compositing via FFmpeg (`ffmpeg-skill`):**

```bash
# Overlay a transparent stickman PNG sequence onto a 1080p background plate
ffmpeg -y -i bg_plate.mp4 -framerate 24 -i frames/char_%05d.png \
  -filter_complex "[0:v][1:v]overlay=0:0:shortest=1[out]" \
  -map "[out]" -c:v libx264 -pix_fmt yuv420p composited.mp4
```

Combine with `voxcpm-voice-design`, `mmaudio-video-sfx`, and `pedalboard-audio-mastering` to finish dialogue, foley, and loudness normalization.
