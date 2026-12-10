---
name: gas-cv-native-resolution
description: Use for /gas-cv-native-resolution. Use when the vision model should keep each image's aspect ratio instead of resizing every image to one square.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Native resolution

`gas-cv-fm-patch` is one square grid. This skill is variable aspect and variable token count.

## Decision

NaViT (Dehghani et al., 2023, https://arxiv.org/abs/2307.06304) packs several images into one sequence and masks attention so they do not see each other. Positions are factorized, not a single learned square table. SigLIP 2's NaFlex variant (Tschannen et al., 2025, https://arxiv.org/abs/2502.14786) is the same idea on a contrastive encoder. Qwen2-VL (Wang et al., 2024, https://arxiv.org/abs/2409.12191) uses dynamic resolution, 2D rotary positions, and then compresses 2x2 tokens before the language model.

If you only need one checkpoint to run at several patch sizes on square images, FlexiViT (Beyer et al., 2023, https://arxiv.org/abs/2212.08013) randomizes the patch size. That is a smaller change. Do not claim native aspect ratio from FlexiViT alone.

## Check

A tall document page and a wide scene must both keep their aspect in the batch. Report tokens per image, not only images per second. A packing bug that lets image A attend to image B shows up as a leak across unrelated photos. Test with a pair that should not interact.

## Checklist

- [ ] Square resize or native aspect is an explicit choice
- [ ] Attention does not cross packed images
- [ ] Token counts are logged
- [ ] A non-square eval image was checked

## References

- https://arxiv.org/abs/2307.06304
- https://arxiv.org/abs/2212.08013
- https://arxiv.org/abs/2502.14786
- https://arxiv.org/abs/2409.12191
