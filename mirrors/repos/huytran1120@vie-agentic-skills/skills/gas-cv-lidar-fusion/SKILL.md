---
name: gas-cv-lidar-fusion
description: Use for /gas-cv-lidar-fusion. Use when combining a LiDAR point cloud with a calibrated camera.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# LiDAR and camera

You need extrinsics, not two models side by side. Calibration is `gas-cv-multicamera-sync` or the rig file the sensor vendor wrote. If you do not have it, stop. A hand-tuned overlay is not fusion.

## Project

Transform points into the camera frame, then project with `K` (`gas-cv-camera-calibration`). Points behind the camera are dropped. A point that lands outside the image is outside, not clamped into a detection.

Painted points can be the input to a fusion model from the repo you pin. Image detections and lidar detections associated only by a nearest pixel are a heuristic. Say so, and measure it (`gas-cv-eval-nuscenes` if that is the set).

## Checklist

- [ ] Extrinsics and `K` are files, not guesses
- [ ] Points behind the camera dropped
- [ ] Association rule written down
- [ ] Val metric named
