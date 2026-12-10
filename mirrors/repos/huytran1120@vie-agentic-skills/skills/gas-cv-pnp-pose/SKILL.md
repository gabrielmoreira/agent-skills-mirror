---
name: gas-cv-pnp-pose
description: Use for /gas-cv-pnp-pose. Use when estimating the pose of a known 3D object or board from one calibrated image with solvePnP.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Perspective-n-point pose

The camera is already calibrated (`gas-cv-camera-calibration`). You have 3D points on the object and the matching 2D pixels. `solvePnP` returns the object pose in the camera frame. A mesh or a learned pose model with no point list is `gas-cv-object-pose`.

```python
ok, rvec, tvec = cv2.solvePnP(
    object_points, image_points, K, dist, flags=cv2.SOLVEPNP_ITERATIVE
)
projected, _ = cv2.projectPoints(object_points, rvec, tvec, K, dist)
err = np.linalg.norm(projected.reshape(-1, 2) - image_points, axis=1).mean()
```

## Flags

- Four or more coplanar points: `SOLVEPNP_IPPE` or `IPPE_SQUARE` for a square. Iterative from a bad start can flip the plane.
- General 3D points: `SOLVEPNP_SQPNP` or iterative. Six or more non-coplanar points.
- Outliers: `solvePnPRansac`, then iterative on the inliers.

`tvec` is in the same unit as `object_points`. A model in millimetres and a board in metres will look like a pose and be wrong by 1000.

## Do not

- Run PnP on an uncalibrated `K` of `fx = width`. That is a guess.
- Treat the pose as true because `ok` is true. `ok` means the solver returned, not that the error is small.
- Use PnP as a tracker by itself. A lost detection needs `gas-cv-tracking` or a fresh detection.

## Checklist

- [ ] Point correspondences are the same index order in 3D and 2D
- [ ] Unit written next to `tvec`
- [ ] Mean reprojection error in pixels recorded
- [ ] Planar vs non-planar flag chosen on purpose
