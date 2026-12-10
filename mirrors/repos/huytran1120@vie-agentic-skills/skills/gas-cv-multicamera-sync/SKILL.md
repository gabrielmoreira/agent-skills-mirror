---
name: gas-cv-multicamera-sync
description: Use for /gas-cv-multicamera-sync. Use when calibrating extrinsics between two or more cameras, or aligning their frames in time.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Multi-camera calibration and sync

Each camera already has intrinsics from `gas-cv-camera-calibration`. This skill is the rigid transform between cameras and the time offset.

## Extrinsics

`stereoCalibrate` needs paired views of the same board at the same moment. Fix intrinsics (`CALIB_FIX_INTRINSIC`) unless you are willing to refit them.

```python
flags = cv2.CALIB_FIX_INTRINSIC
ret, K1, d1, K2, d2, R, T, E, F = cv2.stereoCalibrate(
    obj, img1, img2, K1, d1, K2, d2, (width, height), flags=flags
)
```

`R` and `T` take points in camera 1 to camera 2. `T` is in the board unit. A third camera is another pair that shares camera 1, not a new world invented per pair.

Check epipolar error: matched points should lie on `F`. A pretty stereo pair with a large error is not calibrated.

## Time

Hardware sync (genlock, a shared trigger) is the real answer. If you only have timestamps:

- Store a monotonic timestamp on every frame (`gas-cv-realtime-camera`).
- Pair the nearest timestamps. Drop pairs farther apart than one frame period.
- A rolling shutter plus an unsynced pair will not yield a stable `T` for fast motion. Say so.

Do not estimate a time offset by sliding `T` until a person looks sharp. Calibrate on the board, then check a moving object.

## Checklist

- [ ] Intrinsics frozen or intentionally refit
- [ ] `R`, `T`, and the unit are saved per pair
- [ ] Epipolar error measured
- [ ] Frame pairing rule is timestamp distance, not file order
- [ ] Depth from the pair uses `gas-cv-stereo` after this, not before
