---
name: stickman-video-director
description: "Direct and produce faceless stickman explainer videos from script to MP4: story beats, storyboard approval table, consistent 2D stickman rig rules, planted-foot motion, Kokoro/VoxCPM2 voiceover timing, frame audit, and FFmpeg assembly."
category: video
risk: safe
source: local-original
author: "Vie Agentic Skill contributors"
license: MIT
tags: ["stickman-video-director", "stickman", "faceless-youtube", "storyboard", "kokoro", "explainer-video", "ffmpeg", "2d-animation"]
date_added: "2026-12-19"
---

# Stickman Video Director — Script-to-MP4 Faceless Pipeline

This is an independently authored MIT runbook for directing automated stickman explainer films—combining a strict storyboard approval gate, code-driven 2D stickman animation, local voiceover timing, and automated FFmpeg assembly.

---

## 1. Five-Phase Production Loop

1. **Hook & Concept (3–5 options):** Propose concise story angles matched to the target runtime (`30s` Shorts/Reels, `90s` explainer, or `5m+` YouTube essay).
2. **Audio-First Script & Voiceover:** Write short punchy sentences (10–14 words per beat). Generate `01_voice.wav` locally with **Kokoro-82M** (CPU/Apple Silicon) or **VoxCPM2** (CUDA) via `voxcpm-voice-design`, and measure exact duration per beat before animating.
3. **Storyboard Approval Table:** Present every scene with `Scene #`, `Start–End (s)`, `Narration Line`, `Stickman Pose / Action`, `Props / Text Overlay`, and `Camera Move` (`static`, `zoom-in`, `pan-left`, `cut`). Do not render full MP4 until the user approves the table.
4. **Programmatic Render & Frame Audit:** Render SVG/Canvas/Python frames at `30 FPS` (`1080x1920` for Shorts/Reels or `1920x1080` for YouTube). Verify keyframe snapshots for clipped text, floating feet, or overlapping captions.
5. **Final Mix & Export:** Mux video frames with mastered voiceover, subtle backing music, and synced SRT captions via `ffmpeg-skill`.

---

## 2. Stickman Visual & Motion Standards

- **Consistent stroke geometry:** Keep head radius `r`, torso length `2.4r`, upper/lower arm segments `1.1r`, and upper/lower leg segments `1.25r` fixed so the character never stretches unintentionally.
- **Planted-foot walking:** Lock the stance foot's `(x, y)` on the ground plane during the contact phase while the hip arcs slightly upward at mid-stride; avoid sliding feet across the floor.
- **Readable emotion with minimal lines:** Convey expression through posture (slumped shoulders, raised arms, leaning forward), simple eyebrow tilt, and 1–2 bold accent props per scene rather than noisy backgrounds.
- **Visual style presets:** Pick one palette per video and keep it locked across every scene:
  - *Classic Ink:* `#f8f5ef` paper canvas, `#141414` stroke, `#e11d48` highlight accent.
  - *Chalkboard / Dark Studio:* `#0f172a` slate canvas, `#f8fafc` stroke, `#38bdf8` highlight accent.
  - *Pop Explainer:* `#ffffff` canvas, `#111827` bold stroke, `#f59e0b` and `#10b981` callout badges.

---

## 3. Storyboard Timing Validator (Python 3, Zero Dependencies)

Validate scene durations against the voiceover duration before rendering frames:

```python
import json
from pathlib import Path


def validate_storyboard(path: str, fps: int = 30) -> dict:
    scenes = json.loads(Path(path).read_text(encoding="utf-8"))
    if not scenes:
        raise ValueError("Storyboard must contain at least one scene")
    total_sec = 0.0
    for idx, scene in enumerate(scenes, start=1):
        duration = float(scene["duration_sec"])
        if duration <= 0:
            raise ValueError(f"Scene {idx} has non-positive duration: {duration}")
        if not scene.get("action", "").strip():
            raise ValueError(f"Scene {idx} is missing a stickman action description")
        total_sec += duration
    return {
        "scene_count": len(scenes),
        "total_seconds": round(total_sec, 2),
        "total_frames": int(round(total_sec * fps)),
    }
```

---

## 4. FFmpeg Assembly Template

```bash
ffmpeg -y -framerate 30 -i frames/frame_%05d.png -i audio/final_mix.wav \
  -c:v libx264 -pix_fmt yuv420p -crf 18 -c:a aac -b:a 192k \
  -shortest output/stickman_final.mp4
```

Always check the final MP4 with a quick frame-sample inspection and confirm audio stays synced from first beat to outro.
