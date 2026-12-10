---
name: gas-cv-semi-supervised
description: Use for /gas-cv-semi-supervised. Use when training on a small labeled set plus unlabeled images from the same domain.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Semi-supervised training

Labeled loss on the labeled split. Unlabeled images contribute only where the model is confident. Val is fully labeled and from held-out scenes (`gas-cv-video-data`).

## Recipe

1. Fit the threshold on labeled val, not at 0.5 by habit (`gas-cv-calibration`).
2. Weak augmentation for the pseudo-label, strong augmentation for the training view (`gas-cv-augmentation`). Same image, two views.
3. Unlabeled loss is masked below the threshold. Log the fraction kept. If almost nothing is kept, you do not have a semi-supervised run.
4. Do not take unlabeled frames from the val videos.

A teacher that proposes boxes for a person to accept is `gas-cv-auto-label`, not this loop. Distillation from a frozen teacher is `gas-cv-fm-adaptation`.

## Checklist

- [ ] Val has human labels only
- [ ] Threshold was measured
- [ ] Fraction of unlabeled samples kept is in the log
- [ ] Unlabeled images are not from val scenes
