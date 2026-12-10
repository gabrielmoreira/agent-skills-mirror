---
name: gas-cv-vlm-design
description: Use for /gas-cv-vlm-design. Use when designing a vision-language model from an encoder, a connector, and a language model.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# VLM design

Running CLIP is `gas-cv-vision-language`. This skill is the model you train.

## Pieces

Name the vision tower, the connector, and the LLM. LLaVA (Liu, Li, Wu, and Lee, 2023, https://arxiv.org/abs/2304.08485) is a connector plus instruction tuning. PaliGemma (Beyer et al., 2024, https://arxiv.org/abs/2407.07726) is image plus a task prefix, text out, including boxes as location tokens. InternVL (Chen et al., 2024, https://arxiv.org/abs/2312.14238) scales the tower first and aligns in stages. Florence-2 (Xiao et al., 2023, https://arxiv.org/abs/2311.06242) uses one prompt per task and an auto-annotation set. Qwen2-VL compresses visual tokens before the LLM (`gas-cv-native-resolution`).

## Data rule

Write whether a proprietary VLM wrote the instruction text. Molmo (Deitke et al., 2024, https://arxiv.org/abs/2409.17146) avoided that and collected PixMo instead. If your instructions come from a teacher VLM, the license of that teacher applies (`gas-cv-license`), and you do not call the set human.

Do not train the connector and a new vision tower in one run.

## Checklist

- [ ] Tower, connector, and LLM are named
- [ ] Instruction provenance is written
- [ ] One stage per run
- [ ] A grounding check exists (`gas-cv-vlm-grounding`)

## References

- https://arxiv.org/abs/2304.08485
- https://arxiv.org/abs/2407.07726
- https://arxiv.org/abs/2312.14238
- https://arxiv.org/abs/2311.06242
- https://arxiv.org/abs/2409.12191
- https://arxiv.org/abs/2409.17146
