---
name: gas-cv-object-highlight
description: Use for /gas-cv-object-highlight. Use when filling a detected instance with a translucent color, optionally plus its contour, to point at it.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Object highlight

A filled, translucent mask on the instance. The line outside the body is `gas-cv-silhouette-outline`. A glow on that line is the `glow` argument there. This skill is the fill.

```python
color_layer = np.zeros_like(frame)
color_layer[mask > 0] = color
frame = cv2.addWeighted(color_layer, alpha, frame, 1.0, 0)
```

`alpha` around `0.35` is readable. `1.0` hides the object.

Use the instance mask, not the dilated one, or the highlight spills into the background. One color per track id so the highlight does not flicker between palettes. Reset the color when the id dies.

If you only have boxes, a filled rectangle is a highlight too, and you should say it is a box, not a silhouette.

## Checklist

- [ ] Fill uses the instance mask
- [ ] Alpha is below 1
- [ ] Color is stable per track id
- [ ] Not confused with the offset outline
