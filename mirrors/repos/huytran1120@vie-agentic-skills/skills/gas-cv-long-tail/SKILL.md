---
name: gas-cv-long-tail
description: Use for /gas-cv-long-tail. Use when mining an unlabeled pool for rare classes before you change the loss.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Long-tail mining

Training weights for a rare class are `gas-cv-class-imbalance`. This skill finds more real images of that class.

## Mine

Run the current model on unlabeled images from the same kind of camera. Keep a bounded batch: low confidence, predicted rare class, or disagreement between two checkpoints (`gas-cv-fm-continuous-training`). A person labels that batch (`gas-cv-labeling`). The model's guess is not the label (`gas-cv-auto-label`).

Do not add the mined images to val. Val stays the real frequency.

Cap the batch. Labeling ten thousand low-confidence frames of the common class does not help the rare class.

## After

When the rare class has a val count you trust, the training response is `gas-cv-class-imbalance`. Mining and a new loss in one iteration is two changes (`gas-cv-ablations`).

## Checklist

- [ ] Batch is capped and aimed at the rare class
- [ ] A person labeled it
- [ ] Mined images are train-only
- [ ] Val frequency was not edited to look balanced
