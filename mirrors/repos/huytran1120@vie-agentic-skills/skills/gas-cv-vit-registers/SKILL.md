---
name: gas-cv-vit-registers
description: Use for /gas-cv-vit-registers. Use when ViT feature maps show high-norm tokens on background and dense tasks suffer.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Register tokens

Darcet, Oquab, Mairal, and Bojanowski (2024, https://arxiv.org/abs/2309.16588) show high-norm tokens sitting on low-information patches. The model is using those patches as scratch space. Extra register tokens, discarded at the output, give it a place to do that.

## Decision

Inspect one feature map before you add anything. If the high-norm tokens sit on the object, this is not your bug. If they sit on background, add a small number of registers and rerun the dense probe (`gas-cv-eval-ade20k` or the depth slice you already have). One register is the first experiment. A sweep of counts is a second run (`gas-cv-ablations`).

Do not average the registers into the patch tokens at export time. The paper drops them.

## Checklist

- [ ] A map was inspected before the change
- [ ] Register count is recorded
- [ ] Dense probe compared with and without
- [ ] Registers are not in the exported patch grid

## References

- https://arxiv.org/abs/2309.16588
