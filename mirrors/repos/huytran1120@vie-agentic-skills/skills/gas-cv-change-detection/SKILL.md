---
name: gas-cv-change-detection
description: Use for /gas-cv-change-detection. Use when comparing two aligned images of the same place, such as two dates or two inspections, to mark what changed.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Change detection

Two images, one scene, a difference that is the product. This is not a detector of every object (`gas-cv-detection`) and not a tracker.

## Align first

If the camera moved, register the pair (`gas-cv-pnp-pose`, `gas-cv-multiview`, or a homography for a planar scene) before subtracting. A raw difference of two handheld photos is camera motion.

```python
gray1 = cv2.cvtColor(aligned_a, cv2.COLOR_BGR2GRAY)
gray2 = cv2.cvtColor(aligned_b, cv2.COLOR_BGR2GRAY)
diff = cv2.absdiff(gray1, gray2)
_, mask = cv2.threshold(diff, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
```

Otsu is a start. Shadows and exposure changes light up the whole frame. Normalize exposure or use a model only after the aligned difference is the baseline you measured.

## Split

Train and val pairs must be different places or different date-pairs. Two crops of the same pair in both splits leak (`gas-cv-video-data` has the same rule for frames).

## Score

Pixel F1 or IoU on a labeled change mask (`gas-cv-metrics`). A heat map without a threshold is not a score. Report the threshold.

Learned change models (a tiny segmentation net on the pair) come after the classical baseline is recorded. Do not skip the baseline.

## Checklist

- [ ] Pair is aligned, or the scene is locked off
- [ ] Threshold recorded
- [ ] Val pairs are not crops of train pairs
- [ ] Score is overlap with a change mask, not visual diff
