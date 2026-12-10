---
name: gas-cv-recipe-traffic
description: Use for /gas-cv-recipe-traffic. Use when reading license plates or counting vehicles on a camera the operator is allowed to run.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Traffic and plates

Vehicle boxes and plate text for a road, lot, or gate the operator operates. This is not a tool to follow a person, and not a city-wide identity graph.

## Limits

- State the purpose and how long plate strings are kept. A short retention is the default.
- Do not join plates to a face gallery. Faces stay out unless `gas-cv-faces` rules are already met, which this recipe does not require.
- Do not build a tracker whose job is to name a driver.

## Order

1. Detect vehicles (`gas-cv-detection`). Count with `gas-cv-counting` if the question is volume.
2. Plate region is a second detector or a crop of the vehicle box. A full-frame OCR pass reads signs and noise.
3. Recognize characters with the OCR engine for that alphabet (`gas-cv-ocr-scripts`). Plates are short, fixed fonts, and often skewed. Unwarp the plate quad (`gas-cv-opencv`) before OCR.
4. Score character error on a transcribed val set. A correct-looking plate in a demo is not the metric.
5. Night, rain, and motion blur are `gas-cv-robustness` slices. Report them separately.

## Split

Cameras and days. Adjacent frames of one car in train and val leak the plate string (`gas-cv-video-data`).

## Checklist

- [ ] Purpose and retention written
- [ ] No face or person identity store
- [ ] Plate is cropped and unwarped before OCR
- [ ] Character error on held-out cameras
