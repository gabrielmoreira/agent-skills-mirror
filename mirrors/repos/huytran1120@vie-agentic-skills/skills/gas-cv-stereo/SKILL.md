---
name: gas-cv-stereo
description: Use for /gas-cv-stereo. Use when computing disparity or depth from a calibrated stereo pair with OpenCV, not from a single image.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Stereo depth

A single photo is `gas-cv-depth-pointcloud` (relative or metric monocular). This skill is two cameras, rectified, with a known baseline.

## Requirements

- Two images of the same moment, or a hardware pair you can sync.
- Intrinsics and distortion for each camera, and the rotation and translation between them (`gas-cv-opencv` calibration, `stereoCalibrate` or a factory file).
- Image size matches the calibration. A resized frame needs new intrinsics, not the old matrix.

Rectify:

```python
import cv2
R1, R2, P1, P2, Q, _, _ = cv2.stereoRectify(
    K1, d1, K2, d2, (width, height), R, T, flags=cv2.CALIB_ZERO_DISPARITY, alpha=0
)
map_x, map_y = cv2.initUndistortRectifyMap(K1, d1, R1, P1, (width, height), cv2.CV_16SC2)
left_r = cv2.remap(left, map_x, map_y, cv2.INTER_LINEAR)
```

`initUndistortRectifyMap` returns the x map and the y map. Pass both to `remap`. Do the same for the right camera with `R2` and `P2`.

Disparity:

```python
stereo = cv2.StereoSGBM_create(minDisparity=0, numDisparities=128, blockSize=5)
disp = stereo.compute(cv2.cvtColor(left_r, cv2.COLOR_BGR2GRAY), cv2.cvtColor(right_r, cv2.COLOR_BGR2GRAY))
```

`numDisparities` is divisible by 16. Depth in the rectified frame is `Z = f * baseline / disparity` when disparity is in pixels and baseline is in the same units as the translation you calibrated. OpenCV's SGBM disparity is fixed-point (divide by 16) before that formula. Check `disp.dtype` and the module docs for the scale. A depth map that is off by 16x is that bug.

`Q` from `stereoRectify` is the matrix for `cv2.reprojectImageTo3D`. Prefer that over a hand-rolled Z if you want the point cloud (`gas-cv-depth-pointcloud`).

## Done when

You can name the baseline unit, the disparity scale, and a measured error on a target of known distance. A pretty disparity picture is not a measurement.
