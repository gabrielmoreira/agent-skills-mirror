---
name: gas-cv-rotoscope
description: Use for /gas-cv-rotoscope. Use when cutting a mask by hand or by correction over time, not only drawing an automatic outline.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Rotoscoping

The automatic outline is `gas-cv-silhouette-outline`. This skill is a mask a person can correct.

## Path

Start from a propagated mask (SAM 2 video, or the segmenter in `gas-cv-segmentation`). Step through failures. Correct the mask. Re-propagate from the corrected frame. Do not paint every frame if propagation holds.

Store the mask sequence, not only the composited video. Topology changes (an arm crosses the body) are keyframes, not something a smooth filter should invent.

Export is an alpha sequence or a video with a sidecar mask. The offset line, if you still want it, is the silhouette skill applied to these masks.

## Checklist

- [ ] Corrected frames are the source of the next propagation
- [ ] Masks saved, not only the beauty pass
- [ ] Crossings are keyframes
- [ ] You may use the footage
