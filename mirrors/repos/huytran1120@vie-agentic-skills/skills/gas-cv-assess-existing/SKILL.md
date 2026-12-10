---
name: gas-cv-assess-existing
description: Use for /gas-cv-assess-existing. Use when auditing an existing computer vision model, codebase, and data pipeline to produce a prioritized improvement plan mapped to specific skills.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Audit an existing vision system

Read first. Do not retrain, re-export, or rename their framework in this pass.

## Inventory

Fill this from their files, not from a guess. Leave a field blank if you cannot find it.

| Item | Where you looked | Value |
|---|---|---|
| Task | train script, config | detect, segment, classify, pose, OCR, other |
| Framework | imports | PyTorch, Ultralytics, MMDet, Detectron2, Transformers, custom |
| Entry points | README or `if __name__` | train, val, predict, serve |
| Weight that is actually deployed | config or registry | path and date |
| Metric they quote | last log | name, split, number, date |
| Data root and split rule | dataset file | by video, by camera, or random frame |
| Preprocess | the function both train and serve call, or the two functions | color, resize, norm |
| Deploy target | Dockerfile, device notes | GPU server, CPU, Jetson, Pi |

If train and serve resize differently, that is finding number one. Skill: `gas-cv-io-preprocess` and `gas-cv-framework-map`.

## Checks, in order

1. **Split leakage.** Same video, patient, or camera in train and val. Skill: `gas-cv-video-data`.
2. **Metric matches the task.** Accuracy on a detector, or mAP with no IoU named. Skill: `gas-cv-metrics`.
3. **Val is not the set they tuned on without saying so.** Skill: `gas-cv-reproducibility`.
4. **Per-class and size slices.** A high mAP can hide a dead class. Skill: `gas-cv-error-analysis`.
5. **Labels.** Spot 30 random train images. Skill: `gas-cv-label-noise` if the spot check is dirty.
6. **Deploy gap.** Resolution, camera, or latency they did not measure. Skills: `gas-cv-domain-shift`, `gas-cv-latency-accuracy`, `gas-cv-robustness`.
7. **Features.** Only after 1 to 6 are clean: a frozen linear probe or a larger head that does not move the failed slice. Then `gas-cv-foundation-flywheel`. Do not start there.

## Plan

Write at most five items. Each item is one skill, one change, and the number that would make you keep it.

```text
1. [P0] gas-cv-video-data: remove shared video ids from val. Keep if val mAP drops. The old number was leaked.
2. [P0] gas-cv-error-analysis: table of AP by class and by box area. Keep the table even if you change nothing.
3. [P1] gas-cv-label-noise: review the top disputed class. Keep if the cleaned val moves that class.
4. [P2] gas-cv-latency-accuracy: imgsz 640 vs 960 on the deployed device. Keep the faster one if AP stays inside the gate.
5. [later] gas-cv-foundation-flywheel: only if the failed slice is still flat after data and head fixes.
```

P0 is "the current number cannot be trusted" or "train and serve disagree". P1 is the largest real error. P2 is speed or robustness. Pretraining is not P0 for a working detector.

## Done when

The plan is in the repo (issue or `docs/vision-assessment.md`) and names skills that exist in this pack. No weights were overwritten.
