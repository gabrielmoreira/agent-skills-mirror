---
name: gas-cv-dense-ssl
description: Use for /gas-cv-dense-ssl. Use when a long teacher-student vision run is losing dense feature quality.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Dense self-supervision

DINOv2 (Oquab et al., 2023, https://arxiv.org/abs/2304.07193) showed that a curated mix and a large teacher, distilled down, beat an uncurated crawl for frozen features. DINOv3 (Siméoni et al., 2025, https://arxiv.org/abs/2508.10104) then found that a long schedule still ruins the dense map, and added Gram anchoring to hold it.

## Decision

If the product is a frozen map for detection or segmentation, log a dense probe every checkpoint, not only linear top-1. When the dense number falls while the classification number holds, do not keep training. Turn on the anchoring term from the recipe you pinned, or stop and distill (`gas-cv-fm-adaptation`).

High-norm spots on empty background are `gas-cv-vit-registers`, a different fix.

Data for this run still goes through `gas-cv-fm-data-curation`. Gram anchoring does not make an unlicensed crawl legal.

## Checklist

- [ ] A dense probe is on the schedule
- [ ] Classification and dense numbers are both logged
- [ ] A drop in the dense probe stops the run or changes one term
- [ ] The teacher id that you distill from is recorded

## References

- https://arxiv.org/abs/2304.07193
- https://arxiv.org/abs/2508.10104
