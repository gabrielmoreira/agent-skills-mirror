---
name: gas-cv-eval-ade20k
description: Use for /gas-cv-eval-ade20k. Use when reporting semantic segmentation mIoU on ADE20K.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# ADE20K eval

Metric is mIoU (`gas-cv-metrics`), mean over classes, usually ignoring unlabeled pixels.

## Labels

ADE20K masks are class ids. Confirm whether your file is 0-based train ids or the raw ids that include a shift. A one-off id map zeros every class and still produces a number.

Resize predictions with nearest neighbor to the label size, not the other way around with bilinear on the ids (`gas-cv-io-preprocess`).

Ignore index is part of the score. If you use 255, say so. Do not count ignore pixels as a class.

## Split

Validation only. Do not tune on the test set if you were given one. Report the class count in the mean (150 is the usual ADE20K figure). A mean over 20 classes is a different number.

## Checklist

- [ ] Id map checked on one labeled image
- [ ] Nearest-neighbor resize of the prediction
- [ ] Ignore index stated
- [ ] Val split, class count stated
