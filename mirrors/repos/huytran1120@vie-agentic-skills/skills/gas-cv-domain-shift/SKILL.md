---
name: gas-cv-domain-shift
description: Use for /gas-cv-domain-shift. Use when an existing vision model was trained on one camera, site, or lighting setup and must run on another.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Domain shift

Measure the target slice before you adapt. "It looks different" is not a number.

## Measure

Run the current weights on a labeled sample from the new camera or site. If you have no labels, label a small set (`gas-cv-labeling`) before you fine-tune. An unlabeled target can show qualitative failure (`gas-cv-failure-mining`) but cannot rank a fix.

Compare that number to the source val number. The gap is the shift.

## Fixes, one per cycle

1. **Preprocess.** White balance, exposure, and resize so the tensor matches what training saw (`gas-cv-io-preprocess`). This is free. Do it first.
2. **Robustness augments** on source train only (`gas-cv-robustness`, `gas-cv-augmentation`), then remeasure the target. Val stays real target images, not augmented source.
3. **Fine-tune** on a small labeled target set. Keep source val and target val as separate numbers. A model that forgets the source is a regression if they still deploy there.
4. **More pretraining** only after 1 to 3 fail the gate (`gas-cv-bottleneck-diagnosis`, then `gas-cv-foundation-flywheel`).

## Split

Target images used to fine-tune are not the target test. A handful of frames from the same clip in both is leakage (`gas-cv-video-data`).

## Done when

Source metric and target metric are both in the record, and the shipped weight says which sites it was adapted to.
