---
name: gas-cv-eval-kitti
description: Use for /gas-cv-eval-kitti. Use when scoring KITTI object detection with easy, moderate, and hard difficulty.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# KITTI eval

KITTI has more than one task (detection, tracking, stereo, flow). This card is 2D object detection. Lanes are `gas-cv-lane-detection`. Tracking is `gas-cv-eval-mot` only if you converted to that format, and you must say so.

## Difficulties

Official detection AP is reported for easy, moderate, and hard. Those bins depend on box height, occlusion, and truncation. One COCO-style mAP is not the KITTI number.

Use the KITTI devkit for the label version you have. Do not score the training images you fit on. The test server, if you use it, is a single submission policy you do not probe with dozens of tweaks.

## Checklist

- [ ] Task is 2D detection, stated
- [ ] Easy, moderate, and hard
- [ ] Devkit for that label version
- [ ] Train images are not the score
