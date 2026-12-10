---
name: gas-cv-object-pose
description: Use for /gas-cv-object-pose. Use when estimating a full 6DoF object pose from an image and a mesh or a model, beyond solvePnP on known points.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# 6DoF object pose

Known 2D-3D points and a calibrated camera are `gas-cv-pnp-pose`. This skill is a mesh or a learned pose model.

## Run

Use the repo you pin and its demo script (FoundationPose, MegaPose, or the one already in the project). Do not invent the constructor. The mesh units must match the translation you report. A mesh in millimetres and a pose you treat as metres is wrong by 1000.

## Score

ADD or ADD-S on a held-out set, symmetric objects called out. A low reprojection error on the training views is not ADD. If you only have correspondences, stop and use `gas-cv-pnp-pose`.

This pose does not command a robot (`gas-cv-grasp` is the grasp decision, still not a motor command).

## Checklist

- [ ] Repo script, not an invented class
- [ ] Units written next to the translation
- [ ] ADD or ADD-S on held-out views
- [ ] Correspondences redirected to PnP
