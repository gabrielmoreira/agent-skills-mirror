---
name: gas-cv-opencv
description: Use for /gas-cv-opencv. Use when doing classic computer vision with OpenCV: filtering, edges, contours, features, camera calibration, geometry, or simple tracking without a trained detector.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Classic OpenCV

Package: `opencv-python` or `opencv-python-headless`. SIFT and most calib helpers are in the main wheel on OpenCV 4.4+. Use `opencv-contrib-python` only if you need a contrib module, and do not install it beside `opencv-python`.

SURF stays out. It is patented and not in current OpenCV builds. Use ORB or SIFT.

## Filtering and edges

```python
import cv2
gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
blur = cv2.GaussianBlur(gray, (5, 5), 0)  # ksize odd
edges = cv2.Canny(blur, 50, 150)
```

Tune Canny on a handful of real images and record the thresholds. A threshold that works on one photo is not a parameter.

## Contours (OpenCV 4)

OpenCV 4 returns two values. The three-value form is the OpenCV 3 API.

```python
contours, hierarchy = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
for cnt in contours:
    area = cv2.contourArea(cnt)
    if area < 100:
        continue
    x, y, w, h = cv2.boundingRect(cnt)
    peri = cv2.arcLength(cnt, True)
    approx = cv2.approxPolyDP(cnt, 0.02 * peri, True)
```

Binary masks should be 0 or 255 `uint8` before `findContours`. A boolean array is a silent failure on some versions.

## Features

```python
orb = cv2.ORB_create(nfeatures=1000)
kp, des = orb.detectAndCompute(gray, None)
sift = cv2.SIFT_create()
```

Match with `cv2.BFMatcher(cv2.NORM_HAMMING)` for ORB and `NORM_L2` for SIFT. Lowe ratio test: keep a match when the best distance is less than 0.75 times the second best.

## Calibration

Print a checkerboard or ChArUco. Record `objpoints` (3D grid in millimetres or metres, one unit, documented) and `imgpoints` from `cv2.findChessboardCorners`.

```python
ok, camera_matrix, dist, rvecs, tvecs = cv2.calibrateCamera(
    objpoints, imgpoints, (width, height), None, None
)
undistorted = cv2.undistort(bgr, camera_matrix, dist)
```

- Image size passed to `calibrateCamera` is `(width, height)`, the same size as the images used to detect corners.
- Save `camera_matrix` and `dist`. They belong to that lens and resolution.
- Pose of a known planar target: `cv2.solvePnP`.
- Reprojection error is the acceptance number. Compute it. Do not call a calibration done because the function returned.

## Geometry

- `cv2.getPerspectiveTransform` plus `warpPerspective` for a known quadrilateral (document scanner, court).
- Epipolar geometry needs two calibrated views and matched points. Do not invent a fundamental matrix from one image.

## Simple motion

`cv2.createBackgroundSubtractorMOG2` for a static camera. It is not a detector you can move. For objects that must keep IDs, use `gas-cv-tracking` on top of a detector.

Sparse flow:

```python
next_pts, status, err = cv2.calcOpticalFlowPyrLK(prev_gray, gray, prev_pts, None)
```

## When to stop and use a model

Color threshold and contours are right for a high-contrast part on a controlled background. They fail under shadow, texture, and clutter. That is the handoff to `gas-cv-detection`, not a reason to stack more thresholds.

## Checklist

- [ ] OpenCV 4 contour return (two values)
- [ ] Units and image size written next to the camera matrix
- [ ] Reprojection error measured
- [ ] Binary mask dtype checked
- [ ] One OpenCV wheel, not contrib plus headless plus main
