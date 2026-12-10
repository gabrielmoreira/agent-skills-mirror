---
name: gas-cv-tta
description: Use for /gas-cv-tta. Use when averaging predictions over flips or scales at evaluation time.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Test-time augmentation

TTA changes the number you quote. It is not training augmentation (`gas-cv-augmentation`).

## Use

Ultralytics predict accepts `augment=True` on current releases. Confirm the argument in the installed docs. That path flips and merges inside the library. Do not also flip outside it.

In your own loop, flip or scale, predict, invert the boxes or masks back, then average scores. A flip you forget to invert moves every box and looks like a worse model.

## Report

Say TTA was on, and the latency cost (`gas-cv-latency-accuracy`). A val number with TTA and a deployed model without it are different systems. Ship the one you measured, or quote both.

Do not use TTA while tuning a threshold and then report the threshold as if it were a single forward pass (`gas-cv-calibration`).

## Checklist

- [ ] Geometric transforms are inverted
- [ ] The library is not augmenting twice
- [ ] Latency recorded
- [ ] Deploy matches the quoted setting
