---
name: gas-cv-siglip
description: Use for /gas-cv-siglip. Use when choosing a sigmoid contrastive loss instead of a softmax batch loss for image-text training.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Sigmoid contrastive loss

CLIP's softmax treats the batch as the negative set (`gas-cv-fm-pretraining`). A sigmoid loss scores each pair on its own.

## Decision

Use sigmoid when you cannot all-gather a giant similarity matrix, or when you need to change the positive-to-negative ratio without resizing the batch. Zhai, Mustafa, Kolesnikov, and Beyer (2023, https://arxiv.org/abs/2303.15343) report that the softmax gap closes as the batch grows, and that a batch around 32k was enough in their setup. Do not copy 32k. Measure two batch sizes on your proxy.

SigLIP 2 (Tschannen et al., 2025, https://arxiv.org/abs/2502.14786) does not throw every extra loss in on day one. They stage captioning, self-distillation, and masked prediction. Your first run is sigmoid only. A captioning term is a second run (`gas-cv-ablations`), and CoCa (Yu et al., 2022, https://arxiv.org/abs/2205.01917) is the reference for sharing one graph between contrastive and caption losses.

## Check

Report zero-shot accuracy with the prompt template written down, and a retrieval recall (`gas-cv-image-retrieval`). A captioning loss that helps retrieval but empties the dense map is a trade you record (`gas-cv-dense-ssl`).

## Checklist

- [ ] Softmax or sigmoid is named
- [ ] Batch size was measured, not copied
- [ ] Extra losses are later runs
- [ ] Prompt template is in the eval note

## References

- https://arxiv.org/abs/2303.15343
- https://arxiv.org/abs/2502.14786
- https://arxiv.org/abs/2205.01917
