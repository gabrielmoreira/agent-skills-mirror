---
name: gas-cv-tracking-3d
description: Use for /gas-cv-tracking-3d. Use when keeping a 3D identity for objects across frames, not an image-plane id.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# 3D tracking

Image ids are `gas-cv-tracking`. This skill associates 3D boxes.

## Associate

Match boxes in bird's-eye view with an IoU or a center distance you record. Do not match on image IoU and call it 3D. A missed frame may coast for a short count of frames you set. A long coast invents an object.

Ids reset when the track is lost. Multi-camera 3D still needs time sync (`gas-cv-multicamera-sync`).

## Score

If the dataset is nuScenes, use that devkit's tracking eval and say so. Otherwise report the 3D association metric you defined, with the distance threshold. MOTA on image boxes is `gas-cv-tracking-metrics` and is a different number.

## Checklist

- [ ] Match is in bird's-eye metres
- [ ] Coast length recorded
- [ ] Score is 3D, or you said it is image MOT
- [ ] Lost tracks do not keep an id forever
