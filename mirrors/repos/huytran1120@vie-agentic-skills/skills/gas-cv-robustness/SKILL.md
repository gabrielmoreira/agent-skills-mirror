---
name: gas-cv-robustness
description: Use for /gas-cv-robustness. Use when testing an existing vision model under blur, brightness, compression, resolution, or camera change before calling it ready to deploy.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Robustness

A clean val set from the same camera is not a robustness result.

## Minimum suite

Run their eval script unchanged except the pixels. One corruption at a time.

| Change | How | Record |
|---|---|---|
| Brightness | multiply RGB by 0.6 and by 1.4, clip to the valid range | metric delta |
| Gaussian blur | kernel 5 and 9, sigma documented | metric delta |
| JPEG | quality 40 and 80, then the same preprocess as usual | metric delta |
| Resolution | val at the deploy size, not only the train size | metric delta |
| Camera or site | the held-out site if one exists | metric, not a story |

Use the image size and color order their model expects after the corruption (`gas-cv-framework-map`). Corrupting a BGR tensor as if it were RGB tests the wrong thing.

## How to read it

- Drops only on blur: the train set is too sharp, or small text and edges are the product. Augment blur on train only (`gas-cv-augmentation`) and remeasure.
- Drops on one site: `gas-cv-domain-shift`. Do not add heavier augmentation and call the site solved.
- JPEG drop: the deploy path recompresses. Match that compression in train, or stop recompressing.

Do not claim "robust" from a single corrupted photo.

## People and safety

Robustness here is photometric and camera shift. It is not a license to identify people across sites (`gas-cv-faces`). Bounded noise on a model you operate is `gas-cv-adversarial`.

## Done when

A table of deltas is in the iteration record, and the next cycle names one row.
