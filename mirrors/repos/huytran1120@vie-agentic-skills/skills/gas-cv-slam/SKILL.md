---
name: gas-cv-slam
description: Use for /gas-cv-slam. Use when building or running a visual SLAM system with a map and loop closure, not frame-to-frame odometry alone.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Visual SLAM

Odometry (`gas-cv-visual-odometry`) has no map. SLAM keeps landmarks and closes loops.

## What to run

Do not invent an ORB-SLAM class from memory. Use the version you cloned and its own executable names.

- ORB-SLAM3: https://github.com/UZ-SLAMLab/ORB_SLAM3 . The shipped examples are `mono`, `stereo`, `rgbd`, and their inertial variants. They need a vocabulary file and a YAML of intrinsics for that camera.
- A LiDAR or RGB-D system the project already vendors stays that system. Do not wrap it in a second pose graph.

Feed the calibration from `gas-cv-camera-calibration`. A default PINHOLE block copied from a laptop webcam is not their camera.

## Accept

- Trajectory against a motion-capture or GPS trace if one exists. Report absolute trajectory error only after that alignment. Sim(3) alignment hides scale on monocular runs. Say which alignment you used.
- A loop that does not pull the path back is not closed. Look at the pose-graph log.
- Lost tracking is a failed segment, not a gap you interpolate and still call SLAM.

Monocular SLAM scale is arbitrary until a stereo baseline, an IMU, or a known object (`gas-cv-pnp-pose`) fixes it.

## Checklist

- [ ] Binary and vocabulary come from the repo you named
- [ ] YAML intrinsics match the image size
- [ ] Loop closure observed or reported as absent
- [ ] Scale source named
- [ ] No metric claim without an external trajectory
