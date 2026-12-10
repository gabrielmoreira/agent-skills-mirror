---
name: gas-cv-jepa
description: Use for /gas-cv-jepa. Use when pretraining by predicting embeddings of masked target blocks instead of pixels.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Latent prediction

MAE reconstructs pixels (`gas-cv-fm-pretraining`). This objective predicts the teacher's embedding of a target block from a context block.

## Decision

Use it when you want semantics without a hand-built color jitter recipe. Assran et al. (2023, https://arxiv.org/abs/2301.08243) keep target blocks large and the context spatially spread out. A tiny target or a context that is one corner collapses the task into texture copy. Write the block scales in the config.

Do not add a pixel decoder in the same run. If dense maps are the product, score a frozen probe on a segmentation or depth slice, not only ImageNet top-1.

Video is `gas-cv-video-world`, which starts from the same idea on clips.

## Checklist

- [ ] Target and context scales are in the config
- [ ] No pixel loss in this run
- [ ] A non-classification probe is reported
- [ ] Collapse stops the job (`gas-cv-fm-stability`)

## References

- https://arxiv.org/abs/2301.08243
- https://arxiv.org/abs/2506.09985
