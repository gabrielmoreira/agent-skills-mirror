---
name: gas-cv-keypoint-training
description: Use for /gas-cv-keypoint-training. Use when training a keypoint model, as opposed to running a pretrained pose estimator.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Keypoint training

Running a pose model is `gas-cv-pose`. This skill is the training set and the loss.

## Labels

Each point has x, y, and a visibility flag. The usual COCO flags are 0 (not labeled), 1 (occluded but labeled), 2 (visible). A missing point must not be stored as (0, 0) with visibility 2. That teaches the model the corner of the image.

The Ultralytics pose line format is the one on the pose dataset page for the version you pin. Do not invent the column count. Train from a pose checkpoint:

```bash
yolo train model=yolo26n-pose.pt data=pose.yaml
```

## Score

The metric is OKS, or the pose mAP your trainer prints from OKS (`gas-cv-metrics`). Box mAP on the same run is not the keypoint result. Log per-joint error for the joint the product cares about (a wrist, a corner of a part).

Visibility 0 points are ignored by the loss. If every point is 0, the loss can look healthy while the head learns nothing (`gas-cv-loss-debug`).

## Split

By person or by capture, not by nearby frames of the same body (`gas-cv-video-data`).

## Checklist

- [ ] Visibility flags are real, not a constant
- [ ] (0, 0) is not used as a stand-in for missing
- [ ] OKS or pose mAP is the number you quote
- [ ] Split is not adjacent frames of one subject
