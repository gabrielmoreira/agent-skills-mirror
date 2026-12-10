---
name: gas-cv-bev
description: Use for /gas-cv-bev. Use when predicting a bird's-eye occupancy or detection grid from cameras or lidar.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Occupancy and bird's-eye view

The output is a grid on the ground, in metres. An image semantic mask is `gas-cv-segmentation`.

## Grid

Write cell size, range, and which cell is the ego origin. A model trained at 0.5 m cells is not comparable to 0.1 m cells. Camera-only BEV is not lidar (`gas-cv-lidar`). Say which sensors.

## Score

IoU on the grid, or the detection metric of the benchmark you are on (`gas-cv-eval-nuscenes`). Do not report image mIoU. Val scenes are not in train (`gas-cv-video-data`).

No driving command (`gas-cv-driving`).

## Checklist

- [ ] Cell size and range written
- [ ] Sensors named
- [ ] Metric is on the grid
- [ ] No control output
