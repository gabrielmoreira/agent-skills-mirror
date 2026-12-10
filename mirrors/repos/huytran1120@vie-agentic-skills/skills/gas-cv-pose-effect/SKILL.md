---
name: gas-cv-pose-effect
description: Use for /gas-cv-pose-effect. Use when a visual effect is driven by body or hand keypoints.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Pose-driven effect

Keypoints come from `gas-cv-pose`. The effect is a graphic attached to a joint, not a new estimator.

## Attach

Map the joint index from that model's keypoint order. A left wrist on one model is not index 0 on another. If the joint's confidence is below the threshold you set, hide the graphic for that frame. Do not pin it to (0, 0).

Smooth the joint with the same restraint as the silhouette skill (a short filter). A sticker that lags a full second is wrong. A sticker that jitters is also wrong. Record the threshold and the filter.

This does not identify the person (`gas-cv-faces`).

## Checklist

- [ ] Joint index matches the model
- [ ] Low confidence hides the graphic
- [ ] Filter length recorded
- [ ] No identity stored
