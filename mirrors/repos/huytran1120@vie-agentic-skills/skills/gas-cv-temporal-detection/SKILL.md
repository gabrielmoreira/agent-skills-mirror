---
name: gas-cv-temporal-detection
description: Use for /gas-cv-temporal-detection. Use when localizing an action in time inside a long video, not only classifying a trimmed clip.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Temporal detection

The output is a start time, an end time, and a class. A clip classifier (`gas-cv-action-recognition`) does not do this until you slide it.

## Minimal method

Cut the video into windows with a stride you record. Classify each window. Merge adjacent windows of the same class into a segment. Score with temporal IoU against labeled segments.

That merge is not a learned localizer. Say so. It fails when two actions overlap.

A real localization dataset (ActivityNet or THUMOS style) has timestamps. Do not invent timestamps from a class label on the whole file.

## Score

tIoU at the thresholds you name (0.5 is a common one). mAP over tIoU if you claim a detection number. Frame accuracy is the wrong metric.

## Checklist

- [ ] Windows and stride recorded
- [ ] Ground-truth segments have start and end
- [ ] tIoU threshold stated
- [ ] Overlapping actions called out if the merger cannot handle them
