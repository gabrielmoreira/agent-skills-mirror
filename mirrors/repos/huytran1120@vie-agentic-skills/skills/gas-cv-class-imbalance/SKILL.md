---
name: gas-cv-class-imbalance
description: Use for /gas-cv-class-imbalance. Use when an existing classifier or detector has a rare class that headline accuracy or mAP is hiding.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Class imbalance

Quote per-class AP or recall next to the mean. A 0.9 mAP with one class at 0.05 is a failed class, not a finished model.

## Order of fixes

1. **Count instances** on train and on val. A class with almost no val instances cannot be scored. Collect val first (`gas-cv-labeling`).
2. **Check labels** on that class (`gas-cv-label-noise`). Imbalance tools will amplify a wrong label.
3. **Sample or weight** in their trainer, one method:
   - Ultralytics: their class weights or a data mix they document for the version you pin. Read the train settings page rather than inventing a flag.
   - A custom sampler: oversample the rare class's images, not the same single image a thousand times.
   - Loss weight inverse to frequency, capped so one class does not own the gradient.
4. **More labels** of that class from the real distribution. Finding those images in an unlabeled pool is `gas-cv-long-tail`. Synthetic copies are `gas-cv-generative-aug` and stay out of val.

Change only one of step 3's methods per cycle (`gas-cv-ablations`).

## Do not

- Drop the rare class to raise the mean.
- Use accuracy for a detection problem.
- Oversample val. Val stays the real frequency so the operating point is honest (`gas-cv-calibration`).

## Done when

The rare class has a val count you trust and a before/after AP in the iteration record.
