---
name: gas-cv-visual-odometry
description: Use for /gas-cv-visual-odometry. Use when estimating frame-to-frame camera motion from tracked image points, before a full SLAM system.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Visual odometry

Two frames, a calibrated camera, and points that really match. This is not a map and not loop closure (`gas-cv-slam`).

## Minimal pipeline

1. Detect features (`gas-cv-opencv`: ORB or SIFT).
2. Match with a ratio test.
3. Undistort points with `undistortPoints` before the essential matrix.
4. `findEssentialMat` with RANSAC, then `recoverPose`.

```python
E, inliers = cv2.findEssentialMat(pts1, pts2, K, method=cv2.RANSAC, prob=0.999, threshold=1.0)
_, R, t, _ = cv2.recoverPose(E, pts1, pts2, K)
```

`t` is a direction, not metres. Scale comes from a known baseline (`gas-cv-stereo`), a depth sensor, or wheel odometry. Monocular VO drifts in scale.

## Failure

- Too few inliers: the camera moved too far or the scene is a blank wall. Drop the frame pair.
- Pure rotation: translation from `recoverPose` is noise. Do not integrate it.
- Rolling shutter on a fast turn: the essential matrix model is wrong. Say the estimate is weak.

Integrate `R` and unit `t` only when inliers and a scale source exist. Reset when tracking is lost instead of smoothing a bad pose into the path.

## Checklist

- [ ] Intrinsics used are for this image size
- [ ] Points are undistorted before `findEssentialMat`
- [ ] Inlier count recorded
- [ ] Scale source named, or the path is marked unitless
