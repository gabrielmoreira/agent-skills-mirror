---
name: gas-cv-camera-calibration
description: Use for /gas-cv-camera-calibration. Use when estimating camera intrinsics and distortion from a checkerboard or ChArUco board, beyond a single OpenCV call.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Camera calibration

`gas-cv-opencv` names `calibrateCamera`. This skill is the procedure that makes the matrix usable.

## Board

Prefer a ChArUco board when the pattern can be partly occluded. OpenCV 4.7 and later:

```python
import cv2
dictionary = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_4X4_50)
board = cv2.aruco.CharucoBoard((5, 7), square_mm, marker_mm, dictionary)
detector = cv2.aruco.CharucoDetector(board)
corners, ids, _, _ = detector.detectBoard(gray)
```

`square_mm` and `marker_mm` are the printed sizes in one unit. The translation you get later is in that unit. If `CharucoDetector` is missing, the install is older: `detectMarkers` plus `interpolateCornersCharuco`. Do not mix the two in one script.

A plain checkerboard is `findChessboardCorners` then `cornerSubPix`. The board must be rigid and fill different parts of the frame. Ten near-duplicate views are not a calibration.

## Calibrate

```python
ok, K, dist, rvecs, tvecs = cv2.calibrateCamera(
    object_points, image_points, (width, height), None, None
)
```

`(width, height)` is the image size in pixels, the same size you will undistort. A resized stream needs a new calibration or a scaled `K`.

## Accept

Reprojection error is the mean distance from `projectPoints` back to the detected corners. Record it in pixels. Above about one pixel on a careful board is a reason to reshoot, not a reason to ship. Save `K`, `dist`, image size, and the board square size in one file.

Undistort with `undistort` or `initUndistortRectifyMap` once, then `remap` per frame. Do not call `undistort` inside a 30 fps loop if a map will do.

## Checklist

- [ ] Unit of the board is written next to `K`
- [ ] Image size matches the images used to detect corners
- [ ] Reprojection error computed, not assumed
- [ ] Views cover the corners of the sensor, not one pose
- [ ] Stereo or multi-camera work continues in `gas-cv-stereo` or `gas-cv-multicamera-sync`
