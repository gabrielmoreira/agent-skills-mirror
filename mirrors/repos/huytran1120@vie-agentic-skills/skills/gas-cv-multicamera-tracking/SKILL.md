---
name: gas-cv-multicamera-tracking
description: Use for /gas-cv-multicamera-tracking. Use when associating tracks of the same object across calibrated cameras.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Multi-camera tracking

One camera is `gas-cv-tracking`. Calibration and time are `gas-cv-multicamera-sync`. This skill joins those tracks into one id.

## Order

1. Track inside each camera. Those ids are local. Do not reuse a local id as the global id.
2. Pair frames with the timestamp rule from the sync skill.
3. Associate on geometry you actually have: the same ground plane (a homography per camera) or epipolar distance. Appearance is extra, and for people it is `gas-cv-reid` with that skill's limits.
4. A global id starts when the association is confident and ends when every camera has lost the track. Do not interpolate an id through a long gap.

## Score

`gas-cv-tracking-metrics` on the global ids, per sequence. A high single-camera HOTA does not mean the cross-camera id is right. Hold out a camera or a time range.

File order is not an association. Two people crossing the overlap will swap if you only match centroids in image pixels.

## Checklist

- [ ] Local ids and global ids are different namespaces
- [ ] Time pairing comes from the sync skill
- [ ] Geometry is a homography or an epipolar check you measured
- [ ] Person appearance matching follows `gas-cv-reid`
