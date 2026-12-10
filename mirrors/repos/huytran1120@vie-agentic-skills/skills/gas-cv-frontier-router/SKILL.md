---
name: gas-cv-frontier-router
description: Use for /gas-cv-frontier-router. Use when choosing which frontier-model design skill to open.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Frontier router

The research list is `FRONTIER-RESEARCH.md`. Open one row. A full design pass is `gas-cv-frontier-design`. MAE, DINO-style, or CLIP-style training that already has a config is `gas-cv-fm-pretraining`, not this file.

| Ask | Skill |
|---|---|
| Sigmoid versus softmax contrastive loss | `gas-cv-siglip` |
| Predict latent blocks, not pixels | `gas-cv-jepa` |
| Dense features dying on a long run | `gas-cv-dense-ssl` |
| High-norm junk on background patches | `gas-cv-vit-registers` |
| Native aspect ratio, not a square resize | `gas-cv-native-resolution` |
| Encoder, connector, and an LLM | `gas-cv-vlm-design` |
| Which layer to read | `gas-cv-layer-align` |
| Discrete codes versus continuous features | `gas-cv-visual-tokens` |
| The filter, with train code fixed | `gas-cv-data-filtering` |
| A promptable mask data loop | `gas-cv-sam-engine` |
| Shorter sequences by merging tokens | `gas-cv-token-merge` |
| Sparse experts | `gas-cv-vision-moe` |
| Video prediction, then a small action head | `gas-cv-video-world` |
| Contamination and the benchmark list | `gas-cv-frontier-eval` |
| The answer is not grounded in the image | `gas-cv-vlm-grounding` |
| Boxes from text, including web self-training | `gas-cv-detection` |

## Checklist

- [ ] One skill
- [ ] The iteration sentence says which number must move
- [ ] A released checkpoint you may use is named, or the run is from scratch on licensed data (`gas-cv-license`)
- [ ] Promotion still passes `gas-cv-responsible`
