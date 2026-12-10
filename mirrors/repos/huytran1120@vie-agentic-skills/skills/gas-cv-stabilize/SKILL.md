---
name: gas-cv-stabilize
description: Use for /gas-cv-stabilize. Use when reducing camera shake in a video without changing the scene.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Video stabilization

Estimate motion between frames, smooth the path, warp the frame. Do not crop so hard that the subject leaves the image unless you say the crop is the product.

## Motion

Feature matches (`gas-cv-opencv`) and `cv2.estimateAffinePartial2D` with RANSAC. A full homography on a scene that is not a plane will bend people. Partial affine (translation, rotation, scale) is the default.

Smooth the translation and rotation with a window you record. Warp with `cv2.warpAffine`. Borders are a color or a crop. Say which.

`cv2.videostab` is not in every pip OpenCV build. Use it only if `import` succeeds. Otherwise stay with the affine path above.

## Check

A static background should move less. A person should not stretch. Compare a frame before and after. Stabilizing a tripod shot should change almost nothing.

## Checklist

- [ ] Partial affine unless the scene is a plane
- [ ] Smooth window recorded
- [ ] Border policy stated
- [ ] A tripod clip stays almost still
