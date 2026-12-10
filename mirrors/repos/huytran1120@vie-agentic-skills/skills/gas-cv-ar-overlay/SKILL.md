---
name: gas-cv-ar-overlay
description: Use for /gas-cv-ar-overlay. Use when drawing a 3D graphic on a calibrated camera view of a known object or board.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# AR overlay

The pose is `gas-cv-pnp-pose` or `gas-cv-object-pose`. This skill draws in the image. It does not track an uncalibrated phone by hope.

## Draw

```python
img_pts, _ = cv2.projectPoints(object_points, rvec, tvec, K, dist)
```

`object_points` are the graphic's corners in the same unit as the pose. Project, then draw. If the reprojection error from the pose skill is large, do not draw. A graphic sunk into the wrong plane is a failed pose, not a style.

Occlusion by a person needs a mask (`gas-cv-background-matting` or a depth test). A graphic that paints over a person who is in front is wrong.

## Checklist

- [ ] `K` and distortion are for this image size
- [ ] Units match the pose
- [ ] High reprojection error skips the draw
- [ ] Nearer surfaces win
