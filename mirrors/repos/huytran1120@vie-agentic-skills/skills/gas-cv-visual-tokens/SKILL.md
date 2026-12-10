---
name: gas-cv-visual-tokens
description: Use for /gas-cv-visual-tokens. Use when deciding whether a frontier generator should use discrete visual codes or continuous features.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Visual tokens

A continuous encoder is the default for retrieval and for a VLM tower (`gas-cv-vlm-design`). Discrete codes are for a model that must emit visual tokens the way a language model emits text.

## Decision

VQGAN (Esser, Rombach, and Ommer, 2021, https://arxiv.org/abs/2012.09841) learns a CNN codebook and then models the codes. MAGVIT-v2 (Yu et al., 2024, https://arxiv.org/abs/2310.05737) argues the tokenizer, not the transformer, is why language models lose to diffusion on pixels, and uses one codebook for images and video.

If you need tokens, report codebook usage and a reconstruction error on held-out images before you train the generator. A dead codebook (most codes unused) is a failed tokenizer. If you do not need to sample pixels, stay continuous and do not pay for a codebook.

Reconstruction quality is not a downstream detection score. Check both if the tokens will feed a detector.

## Checklist

- [ ] Discrete or continuous is explicit
- [ ] Codebook usage is logged if discrete
- [ ] Held-out reconstruction is reported before the generator
- [ ] A downstream probe exists if the tokens are features

## References

- https://arxiv.org/abs/2012.09841
- https://arxiv.org/abs/2310.05737
