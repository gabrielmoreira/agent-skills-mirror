---
name: gas-cv-multi-label
description: Use for /gas-cv-multi-label. Use when one image can have several labels at once, so softmax and top-1 are the wrong head.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Multi-label classification

`gas-cv-classification` is one class per image. Here each label is an independent yes or no.

## Head and loss

Sigmoid per logit, `BCEWithLogitsLoss`. Do not use softmax. Softmax forces the scores to sum to one, so two true labels fight.

```python
loss = torch.nn.functional.binary_cross_entropy_with_logits(logits, targets_float)
probs = torch.sigmoid(logits)
```

`targets_float` is 0 or 1 with shape `(batch, num_labels)`. A missing label is not the same as a true negative. If the annotator did not look for that class, mask that logit out of the loss. Do not train it as zero.

## Metrics

Per-label average precision, and macro F1 at a threshold fit on a calibration split (`gas-cv-calibration`). Mean accuracy hides a rare label (`gas-cv-class-imbalance`).

The threshold is per label if the scores are not calibrated to the same scale. Record the thresholds next to the checkpoint.

## Checklist

- [ ] Loss is BCE with logits, not cross-entropy
- [ ] Unknown labels are masked, not forced to zero
- [ ] Per-label AP reported
- [ ] Thresholds are not a single 0.5 copied from a blog unless you measured it
