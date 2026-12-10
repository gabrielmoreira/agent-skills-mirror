---
name: gas-cv-super-resolution
description: Use for /gas-cv-super-resolution. Use when upscaling or restoring images before a vision model, and checking that the downstream metric actually moves.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Super-resolution and restoration

A sharper image is not a better detector until you measure (`gas-cv-metrics`).

## Tool

The usual open restorer is Real-ESRGAN (https://github.com/xinntao/Real-ESRGAN), package `realesrgan`, weights from that repo's releases. The class name in the installed package is the one its README shows (`RealESRGANer` in current releases). If the import path differs, read the package you pinned. Do not guess a second class name.

Match the scale (2x or 4x) to the weight file. A 4x weight run as 2x is the wrong model.

## Where it sits

- Restore for a human looking at a crop: this skill is the product.
- Restore before a detector: run val with and without it (`gas-cv-ablations`). Keep it only if the slice you care about moves. Upscaling also multiplies cost (`gas-cv-latency-accuracy`).
- Do not train on the restored images and test on raw ones without saying so. That is a domain gap (`gas-cv-domain-shift`).

## Checklist

- [ ] Scale matches the checkpoint
- [ ] Downstream metric compared, if a model consumes the output
- [ ] Train and val see the same restoration, or the difference is the experiment
