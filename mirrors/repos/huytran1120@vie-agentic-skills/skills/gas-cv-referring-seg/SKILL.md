---
name: gas-cv-referring-seg
description: Use for /gas-cv-referring-seg. Use when a text phrase should select one object and return its mask.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Referring segmentation

The input is an image and a phrase ("the red mug on the left"). The output is one mask. Boxes from text with no phrase-to-instance match are `gas-cv-detection` (Grounding DINO). A class mask with no text is `gas-cv-segmentation`.

## Model

CLIPSeg is a documented starting point:

```python
from transformers import CLIPSegProcessor, CLIPSegForImageSegmentation
model_id = "CIDAS/clipseg-rd64-refined"
processor = CLIPSegProcessor.from_pretrained(model_id)
model = CLIPSegForImageSegmentation.from_pretrained(model_id)
inputs = processor(text=["the red mug"], images=image, padding=True, return_tensors="pt")
```

Threshold the sigmoid logits. If the id 404s, use the card you actually loaded. Confirm the output is a single mask, not a class map.

## Score

Intersection over union against a mask labeled for that phrase. A box IoU is a different task. Phrases in val were not in train. Two phrases for the same object are two examples. Do not score with a detector mAP.

## Checklist

- [ ] One phrase, one mask
- [ ] Threshold recorded
- [ ] Mask IoU on held-out phrases
- [ ] Not reported as detection mAP
