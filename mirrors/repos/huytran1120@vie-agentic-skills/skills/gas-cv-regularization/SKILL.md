---
name: gas-cv-regularization
description: Use for /gas-cv-regularization. Use when adding weight decay, label smoothing, dropout, or stochastic depth to a vision model.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Regularization

Pixels transforms are `gas-cv-augmentation`. This skill is the penalty on the weights or the targets.

## One at a time

- Weight decay in the optimizer (`gas-cv-optimizers`). Do not also multiply the loss by a second decay.
- Label smoothing on single-label classification: `cross_entropy(..., label_smoothing=...)`. Do not smooth a multi-label sigmoid problem (`gas-cv-multi-label`) unless you have a reason you measured.
- Dropout or drop-path only on layers the architecture already uses. Adding dropout to a detector head that was not trained with it is a new model.

Turn one knob (`gas-cv-ablations`). If train accuracy is already below val, you do not have an overfitting problem (`gas-cv-overfit`). Regularizing that run makes it worse.

## Checklist

- [ ] One method
- [ ] Not doubled with the trainer's own weight decay
- [ ] Label smoothing only for the loss that supports it
- [ ] Val compared to the unregularized run
