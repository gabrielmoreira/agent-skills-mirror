---
name: gas-cv-calibration
description: Use for /gas-cv-calibration. Use when an existing vision model's scores do not match its accuracy, or when a decision threshold must be set from a calibration split.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Calibration and thresholds

mAP ranks boxes. A threshold of 0.5 is a decision. Those are different problems. Fix the decision on a split you did not use to pick the checkpoint.

## Classification

Hold out a calibration split, or accept that the threshold was fit on val and say that in the note.

Temperature scaling fits one scalar T by minimizing NLL. It does not change argmax.

```python
import torch
scaled = logits / T  # T > 0, fit on the calibration split only
probs = torch.softmax(scaled, dim=-1)
```

Reliability: bin the max probability. For each bin, compare mean confidence to accuracy. The gap is what you plot. Expected calibration error is the weighted average of those gaps. Publish the bin count.

Do not temperature-scale on the test set.

## Detection

Score threshold and NMS IoU both move precision and recall. Sweep them on the calibration split. Report the operating point next to mAP, which does not use your chosen threshold the same way (COCO-style AP sweeps confidence).

Over-confident small boxes: raise the threshold for that class only if the sweep says so. Do not copy 0.25 from a tutorial into production.

## What calibration will not fix

- A missed object that was never proposed. That is recall, `gas-cv-error-analysis`.
- A wrong label. `gas-cv-label-noise`.
- A model that is accurate but slow. `gas-cv-latency-accuracy`.

## Done when

The shipped config records the threshold, the split it was fit on, and a reliability note or a precision-recall point. The test set was not used to pick T.
