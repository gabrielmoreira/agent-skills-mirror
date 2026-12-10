---
name: gas-cv-depth-sensors
description: Use for /gas-cv-depth-sensors. Use when reading depth from an Intel RealSense or a Stereolabs ZED.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Depth cameras

Monocular depth models are `gas-cv-depth-pointcloud`. A calibrated stereo pair you built is `gas-cv-stereo`. This skill is the vendor sensor.

## RealSense

`pyrealsense2` must match the camera firmware the SDK release notes name.

```python
import pyrealsense2 as rs
pipeline = rs.pipeline()
pipeline.start()
```

Align depth to color with `rs.align` before you use the color intrinsics. Unaligned depth pixels are not color pixels.

## ZED

Use `pyzed.sl` from the ZED SDK that matches the camera. Open the camera, grab a frame, and read the measures the installed API names. If the import fails, the SDK is not installed. Do not stub the depth with zeros.

## Check

Depth units (millimetres versus metres) written down. A hole in the depth image is missing data, not a range of zero, unless the SDK says zero means missing.

## Checklist

- [ ] SDK matches the camera
- [ ] Depth aligned to color before fusion
- [ ] Units recorded
- [ ] Missing depth is not treated as zero range unless the SDK says so
