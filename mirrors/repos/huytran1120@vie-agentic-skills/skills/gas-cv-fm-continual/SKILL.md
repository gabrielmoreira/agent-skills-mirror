---
name: gas-cv-fm-continual
description: Use for /gas-cv-fm-continual. Use when updating a vision model on new data without wiping accuracy on the old distribution.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Continual learning

The flywheel cadence is `gas-cv-fm-continuous-training`. This skill is forgetting.

## Measure first

Keep a frozen replay of the old val slices. After the update, score old and new. If old drops more than the gate (`gas-cv-fm-evaluation`), the update forgot, even if the new slice looks better.

## One method

Pick one, and compare to fine-tuning on the new data only (`gas-cv-ablations`):

- Replay: mix a capped sample of the old training data you are still allowed to use (`gas-cv-license`).
- A lower learning rate on the backbone (`gas-cv-lr-schedule`).
- Do not invent an EWC penalty from memory. If you use a library, call the function its docs name and record the coefficient.

Val for the old slice is never mixed into the new training set (`gas-cv-video-data`).

## Checklist

- [ ] Old and new slices both scored
- [ ] One anti-forgetting method
- [ ] Replay data is still licensed
- [ ] A drop on the old slice blocks promotion
