---
name: gas-cv-lane-detection
description: Use for /gas-cv-lane-detection. Use when marking lane lines in a forward-facing road image. This does not produce a driving command.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Lane detection

Perception of lane lines. Not a steering output, not a planner, and not a claim you may drive with it.

## Baseline

A forward camera, a region of interest in the lower image, edges, then line segments:

```python
lines = cv2.HoughLinesP(edges, 1, np.pi / 180, threshold, minLineLength=40, maxLineGap=20)
```

`threshold`, `minLineLength`, and `maxLineGap` come from a labeled sample, not from a copied constant you never looked at. If the road is not the lower half of the frame, the ROI is wrong. Say so.

When paint is worn or the light changes, Hough fails. The next model is a lane mask (`gas-cv-segmentation`) and a polyline fit. Do not jump to a detector of cars.

## Score

Pixel IoU of the lane mask, or the mean distance of sampled points to the labeled polyline. Say which. KITTI and other road benchmarks are separate cards when you are on that dataset (`gas-cv-eval-kitti` is objects, not lanes, unless you say you are on a lane split).

## Checklist

- [ ] No control output
- [ ] ROI matches this camera
- [ ] Hough thresholds were checked on labels
- [ ] The metric is mask IoU or point distance
