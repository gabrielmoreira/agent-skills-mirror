---
name: gas-cv-panoptic
description: Use for /gas-cv-panoptic. Use when one model must label both thing instances and stuff regions, and the score is panoptic quality.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Panoptic segmentation

Instance masks are `gas-cv-segmentation`. Stuff-only pixels are a semantic model. Panoptic is both: each pixel is a thing instance or a stuff class, and the score is panoptic quality (PQ), not mAP and not mIoU alone.

## Model

Use a checkpoint that emits panoptic output. Mask2Former on the hub is the usual one:

```python
from transformers import AutoImageProcessor, Mask2FormerForUniversalSegmentation
model_id = "facebook/mask2former-swin-small-coco-panoptic"
processor = AutoImageProcessor.from_pretrained(model_id)
model = Mask2FormerForUniversalSegmentation.from_pretrained(model_id)
```

If that id 404s, use the panoptic id on the card you downloaded. Decode with the processor method the installed docs name (`post_process_panoptic_segmentation` on current Transformers). Read the docstring before you ship it. A semantic argmax is not a panoptic map.

YOLO-seg does not emit stuff classes. Do not report PQ from it.

## Score

PQ matches segments, then averages recognition and segmentation quality. Report PQ on things and on stuff separately when the tool prints them. A high stuff IoU can hide broken instance ids.

Val images are not in train. Thing ids are per image. Do not require the same instance id across images.

## Checklist

- [ ] Checkpoint is panoptic, not instance-only
- [ ] PQ, not only mIoU
- [ ] Thing and stuff both reported
- [ ] Decode method matches the installed processor
