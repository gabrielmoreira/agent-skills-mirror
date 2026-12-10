---
name: gas-cv-layer-align
description: Use for /gas-cv-layer-align. Use when the features you need are in an intermediate layer rather than the final embedding.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Which layer

Bolya et al. (2025, https://arxiv.org/abs/2504.13181) found that a contrastive encoder can hide language-aligned and spatially aligned features in intermediate layers. Reading only the last token throws those away.

## Decision

Probe at least three depths: early, middle, and final. Use the same frozen eval (`gas-cv-fm-adaptation`) for a classification number and a dense number. Pick the depth that wins the product task. If language and dense tasks want different depths, that is two readouts, not a reason to average them.

An alignment stage that moves the useful layer to the end is a second run. Record the layer index in the model card (`gas-cv-fm-release`). A checkpoint without a layer index is not reproducible (`gas-cv-reproducibility`).

## Checklist

- [ ] Three depths were probed
- [ ] The product task picked the layer
- [ ] The index is in the card
- [ ] Language and dense readouts are not silently averaged

## References

- https://arxiv.org/abs/2504.13181
