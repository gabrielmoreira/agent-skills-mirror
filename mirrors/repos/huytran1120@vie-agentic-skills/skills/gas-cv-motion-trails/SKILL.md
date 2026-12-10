---
name: gas-cv-motion-trails
description: Use for /gas-cv-motion-trails. Use when drawing a fading trail behind a tracked object, not a static outline.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Motion trails

A trail is history. It needs a stable id (`gas-cv-tracking` or the id logic in `gas-cv-silhouette-outline`). Without an id, the trail jumps to whoever is closest.

## Draw

Keep a short deque of points per track id (centroid, or a resampled contour). Each frame, draw older points with lower alpha.

```python
overlay = frame.copy()
for age, point in enumerate(reversed(history)):
    fade = max(0.0, 1.0 - age / max_age)
    cv2.circle(overlay, point, radius, color, thickness, lineType=cv2.LINE_AA)
# blend per age or draw into a float buffer
frame = cv2.addWeighted(overlay, 0.5, frame, 0.5, 0)
```

Per-point alpha needs a float buffer or several `addWeighted` steps. One `addWeighted` on the whole overlay fades the object too. Draw the trail into a black layer, then add.

Drop the deque on id loss and on a cut. A trail through a cut is a lie.

## Checklist

- [ ] One deque per track id
- [ ] Trail clears when the id is lost
- [ ] Fade is on the trail layer, not the whole frame
- [ ] Length is a parameter
