---
name: gas-cv-loss-debug
description: Use for /gas-cv-loss-debug. Use when a vision loss is NaN, stuck at zero, or dominated by one term.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Loss debugging

Log every term the trainer adds (box, class, mask, keypoint). A single total hides a term that is zero or exploding.

## Checks

- A term that is exactly zero every step means no positive samples. The assigner or the empty labels are the bug (`gas-cv-detector-training`), not the learning rate.
- Class index off by one: the loss falls slowly and val stays at chance. Print a target id and a class name from `gas-cv-label-ontology`.
- Ignore index included in the loss paints the void class (`gas-cv-segmentation-training`).
- NaN in FP32 is not an AMP problem (`gas-cv-amp-debug`). Look for a log of zero, a division by the positive count, or a target outside the class range.

Do not multiply a noisy term by zero to make the total pretty. Fix the term or drop it in an ablation.

## Checklist

- [ ] Each term is logged
- [ ] Positive-sample count is logged
- [ ] Class ids checked against the ontology
- [ ] One term changed per run
