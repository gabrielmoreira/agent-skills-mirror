---
name: gas-cv-segmentation-training
description: Use for /gas-cv-segmentation-training. Use when training a semantic or instance segmentation head and choosing the pixel loss.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Segmentation training

`gas-cv-segmentation` picks the mask model. This skill is the loss and the label map.

## Semantic

Cross-entropy on class ids, plus Dice if the rare class disappears. Ignore index (often 255) must match the mask (`gas-cv-eval-ade20k`, `gas-cv-eval-cityscapes`).

```python
loss_ce = torch.nn.functional.cross_entropy(logits, target, ignore_index=255)
```

Dice is on probabilities after softmax, with the ignore pixels removed. Do not Dice the ignore class.

Resize the network output to the label with bilinear on logits, or nearest on the argmax when you score. Do not bilinear the class ids.

## Instance

Mask loss is the one in that framework (Mask R-CNN's binary mask loss, or the YOLO-seg mask branch). Do not add a semantic Dice on top unless the ablation says so.

Class imbalance of pixels is normal. Report per-class IoU, not only mean (`gas-cv-metrics`).

## Checklist

- [ ] Ignore index matches the files
- [ ] Rare class IoU reported
- [ ] One extra loss at a time
- [ ] Label ids checked on a single image
