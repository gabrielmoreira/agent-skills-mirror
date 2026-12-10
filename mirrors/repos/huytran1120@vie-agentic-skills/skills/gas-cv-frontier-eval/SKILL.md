---
name: gas-cv-frontier-eval
description: Use for /gas-cv-frontier-eval. Use when a frontier model score may be inflated by contamination or by an unstated benchmark list.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Frontier evaluation

Task metrics stay on their cards (`gas-cv-eval-imagenet` and the rest). The internal gate is `gas-cv-fm-evaluation`. This skill is whether the number is clean.

## Contamination

Song et al. (2024, https://arxiv.org/abs/2411.03823) separate text leakage in the language pretraining from image-text leakage in the vision stage. Before you quote a public benchmark, write whether that benchmark could have been in either stage. If you cannot tell, the number is unlabeled, not a record.

A headline table lists every benchmark you computed, including the ones that did not move (`gas-cv-significance`). DataComp's point (https://arxiv.org/abs/2304.14108) is a fixed suite, not the single dataset you won.

## Checklist

- [ ] Each public number has a contamination note
- [ ] The full suite is in the table
- [ ] The gate file is unchanged in the training commit
- [ ] A visual-versus-language failure uses `gas-cv-vlm-grounding`

## References

- https://arxiv.org/abs/2411.03823
- https://arxiv.org/abs/2304.14108
- https://arxiv.org/abs/2310.14566
