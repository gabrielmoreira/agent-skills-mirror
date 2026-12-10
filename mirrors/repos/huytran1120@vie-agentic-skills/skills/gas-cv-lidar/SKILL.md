---
name: gas-cv-lidar
description: Use for /gas-cv-lidar. Use when detecting objects in a LiDAR point cloud.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# LiDAR detection

Image boxes are `gas-cv-detection`. A point cloud from a depth camera or a file is `gas-cv-depth-pointcloud` until you need 3D boxes.

## Model

Use the detector repo you pin (OpenPCDet, mmdet3d, or the one the project already vendors). Train and eval with its config names. Do not invent a class called `LidarDetector`. The point format (x, y, z, intensity) must match that config. A camera-only checkpoint will not read a bin of points.

## Score

KITTI's 3D or bird's-eye split, or nuScenes (`gas-cv-eval-kitti`, `gas-cv-eval-nuscenes`), on the val set. Image mAP is the wrong number. Say the range in metres.

This does not steer a vehicle (`gas-cv-driving`).

## Checklist

- [ ] Repo and config named
- [ ] Point features match the config
- [ ] 3D or bird's-eye metric on val
- [ ] No control output
