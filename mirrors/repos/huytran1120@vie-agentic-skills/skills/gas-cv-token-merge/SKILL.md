---
name: gas-cv-token-merge
description: Use for /gas-cv-token-merge. Use when shortening a ViT sequence by merging similar tokens.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Token merging

Bolya et al. (Token Merging, arXiv:2210.09461, https://arxiv.org/abs/2210.09461, as cited by Minderer et al., 2024) merge similar tokens so a ViT does less work. OWLv2 uses token dropping as a separate efficiency knob (https://arxiv.org/abs/2306.09683).

## Decision

Merge or drop only after a matched baseline at full length. The number that matters is the dense or detection metric, not only top-1. Record the fraction of tokens removed and the latency (`gas-cv-latency-accuracy`).

If the product is a feature map on every patch (`gas-cv-dense-ssl`), merging destroys locations unless you scatter the merged token back. Say which you do. A map that is smooth because tokens were deleted is not a better map.

## Checklist

- [ ] Full-length baseline exists
- [ ] Fraction removed is recorded
- [ ] Dense or detection metric is the gate
- [ ] Locations are defined after the merge

## References

- https://arxiv.org/abs/2210.09461
- https://arxiv.org/abs/2306.09683
