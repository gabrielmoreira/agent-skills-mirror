---
name: gas-cv-recipe-inspection
description: Use for /gas-cv-recipe-inspection. Use when building or improving an industrial visual inspection setup with a controlled camera, a normal set, and a small defect set.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Inspection recipe

A line camera and a known part. Not a web-scale encoder.

## Order

1. **Fix the rig.** Light, focus, and trigger so the part sits in the same pixels. A model will not undo a moving exposure. Write the camera settings in the repo.
2. **Classical checks** that are stable: presence of a hole by a contour or a template (`gas-cv-opencv`). Use them when the defect is a missing geometric feature on a clean background.
3. **Anomaly or detector.** Mostly good images: `gas-cv-anomaly-detection`. Named defect classes with boxes: `gas-cv-detection`.
4. **Count and false scrap.** The factory metric is false scrap and missed defects, not mAP. Put those two numbers in the gate (`gas-cv-calibration` for the threshold).
5. **Shift.** A new batch of material or a new light is `gas-cv-domain-shift`. Re-measure before you retrain.

## Do not

- Start with foundation pretraining.
- Train on video frames that leak (`gas-cv-video-data`).
- Ship a threshold tuned on the same images you will use to claim the false-scrap rate.

## Done when

The note has the rig settings, the normal and defect counts, and the false-scrap and miss rates on a later lot.
