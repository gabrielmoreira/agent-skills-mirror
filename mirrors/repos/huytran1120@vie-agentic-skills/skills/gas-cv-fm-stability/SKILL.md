---
name: gas-cv-fm-stability
description: Use for /gas-cv-fm-stability. Use when an in-house ViT pretraining loss spikes, goes NaN, or diverges across seeds.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# ViT training stability

The recipe is `gas-cv-fm-pretraining`. A NaN from mixed precision on one GPU is `gas-cv-amp-debug`. This skill is the transformer run that diverges.

## Order

1. Same batch, FP32, one GPU. If that is also NaN, the loss or the data is wrong (`gas-cv-loss-debug`), not the cluster.
2. If only the large run fails, check learning rate against batch (`gas-cv-lr-schedule`) and that every rank saw the same data version (`gas-cv-fm-distributed-train`).
3. Gradient clipping is a response after you have seen a spike, not a default you copy. Record the clip value.
4. Two seeds that diverge mean the run is unstable. Do not promote either (`gas-cv-fm-release`).

Do not change the objective and the learning rate in the same night.

## Checklist

- [ ] FP32 single-GPU control
- [ ] Learning rate and batch recorded together
- [ ] Clip value recorded only if you turned clipping on
- [ ] Unstable seeds are not promoted
