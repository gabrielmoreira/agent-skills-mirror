---
name: gas-cv-data-filtering
description: Use for /gas-cv-data-filtering. Use when the experiment is the image-text filter, and the trainer and the eval are held fixed.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Data filtering

Dedup and safety filters are `gas-cv-fm-data-curation`. This skill is a contest between filters.

## Protocol

DataComp (Gadre, Ilharco, Fang, et al., 2023, https://arxiv.org/abs/2304.14108) fixes the CLIP training code and the 38-test suite, and changes the subset. Do the same: one trainer, one eval, two filters (`gas-cv-ablations`).

Fang et al. (2023, https://arxiv.org/abs/2309.17425) show a filter network trained on high-quality pairs can beat a filter that merely scores well on ImageNet. Do not pick the filter by its own ImageNet accuracy. Pick it by the model the filtered set trains.

MetaCLIP (Xu et al., 2023, https://arxiv.org/abs/2309.16671) balances a pool against a concept list instead of only thresholding a similarity. A single global threshold throws away rare concepts (`gas-cv-long-tail`).

LAION-5B (Schuhmann et al., 2022, https://arxiv.org/abs/2210.08402) is a filtered pool with NSFW and watermark scores. Those scores are not a license to train (`gas-cv-license`).

## Checklist

- [ ] Trainer and eval are identical across filters
- [ ] The filter is chosen by the trained model's eval
- [ ] Rare concepts are counted, not only the mean
- [ ] License is separate from the CLIP score

## References

- https://arxiv.org/abs/2304.14108
- https://arxiv.org/abs/2309.17425
- https://arxiv.org/abs/2309.16671
- https://arxiv.org/abs/2210.08402
