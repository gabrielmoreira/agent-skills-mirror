---
name: gas-cv-sam-engine
description: Use for /gas-cv-sam-engine. Use when building a data loop that collects promptable masks, not when running a released SAM checkpoint.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Promptable mask data engine

Inference with a released SAM or SAM 2 checkpoint is `gas-cv-segmentation`. This skill is the loop that makes the masks.

## Loop

Kirillov et al. (2023, https://arxiv.org/abs/2304.02643) alternate model and annotators: the model proposes, a person corrects, the corrected masks train the next model. SAM 2 (Ravi et al., 2024, https://arxiv.org/abs/2408.00714) adds prompts on later frames and a memory so the correction applies across the clip.

Write the prompt types you accept (point, box, mask). A box-only loop is not the same task as a point loop. Keep a human-audited slice out of the training proposal set (`gas-cv-auto-label`, `gas-cv-labeler-qa`). Video frames from one clip stay in one split (`gas-cv-video-data`).

Do not call the model zero-shot on your val images and then train on those masks.

## Checklist

- [ ] Prompt types are listed
- [ ] A human audit slice is frozen
- [ ] Corrections, not only proposals, enter the next train set
- [ ] Released-checkpoint inference stays in `gas-cv-segmentation`

## References

- https://arxiv.org/abs/2304.02643
- https://arxiv.org/abs/2408.00714
