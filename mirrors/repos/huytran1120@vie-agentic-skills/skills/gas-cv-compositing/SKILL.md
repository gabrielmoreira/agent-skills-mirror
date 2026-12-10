---
name: gas-cv-compositing
description: Use for /gas-cv-compositing. Use when stacking several visual layers, including an alpha matte, into one frame on a schedule.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Stream compositing

The matte itself is `gas-cv-background-matting`. A single outline is `gas-cv-silhouette-outline`. This skill is the order of layers and the timestamps.

## Stack

Back to front: background, keyed person or object, graphics (`gas-cv-ar-overlay`, `gas-cv-pose-effect`). Each layer has an alpha. A layer with no timestamp alignment plays late. Use the frame time from `gas-cv-realtime-camera`, not the arrival order of a slow network packet.

```python
out = layer * alpha + out * (1.0 - alpha)
```

`alpha` is 0 to 1. Work in float. Convert to uint8 once at the end.

Drop a late layer rather than delaying the program output past the frame budget (`gas-cv-stream-scale`).

## Checklist

- [ ] Order is back to front
- [ ] Alpha is 0 to 1
- [ ] Layers share a clock
- [ ] A late layer is dropped, not queued without a bound
