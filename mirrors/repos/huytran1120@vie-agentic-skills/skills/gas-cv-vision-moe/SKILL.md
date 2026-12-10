---
name: gas-cv-vision-moe
description: Use for /gas-cv-vision-moe. Use when replacing dense ViT blocks with sparse experts.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Vision mixture of experts

Riquelme et al. (2021, https://arxiv.org/abs/2106.05974) replace dense feed-forward blocks with routed experts. A 15B sparse model in that paper matched strong dense accuracy at lower inference compute, and routing can spend less compute on easy images.

## Decision

A dense proxy of the same data is the baseline (`gas-cv-fm-scaling`). Turn on experts only if the dense proxy has already learned. Log the fraction of tokens per expert. An expert that receives almost nothing is a dead expert, not capacity.

Inference cost is the routed cost, not the parameter count (`gas-cv-infer-cost`). A 15B sparse model that always activates every expert is a dense model with extra steps.

Do not change the objective in the same run.

## Checklist

- [ ] Dense baseline is measured
- [ ] Per-expert token fraction is logged
- [ ] Inference cost uses activated parameters
- [ ] Objective is unchanged

## References

- https://arxiv.org/abs/2106.05974
