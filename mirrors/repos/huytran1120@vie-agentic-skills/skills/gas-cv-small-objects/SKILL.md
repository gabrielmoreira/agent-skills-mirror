---
name: gas-cv-small-objects
description: Use for /gas-cv-small-objects. Use when an existing detector misses small objects and you need tiling, image size, or a size-sliced metric before changing the backbone.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Small objects

Confirm the miss with `gas-cv-error-analysis` (AP for area under 32 squared pixels at the scored resolution). Then change representation, not the family name.

## Levers, one per cycle

1. **Score at a larger `imgsz`** if the deploy device can pay (`gas-cv-latency-accuracy`).
2. **Tile inference.** [SAHI](https://github.com/obss/sahi) slices the image, runs their detector, and merges boxes.

```python
from sahi import AutoDetectionModel
from sahi.predict import get_sliced_prediction

model = AutoDetectionModel.from_pretrained(
    model_type="ultralytics",
    model_path="best.pt",
    confidence_threshold=0.25,
    device="cpu",
)
pred = get_sliced_prediction(
    "image.jpg",
    model,
    slice_height=512,
    slice_width=512,
    overlap_height_ratio=0.2,
    overlap_width_ratio=0.2,
)
```

`model_type` must be one their installed SAHI lists (`ultralytics`, `mmdet`, `huggingface`, and others). If `from_pretrained` rejects the type, open that version's README. Do not guess a new type string.

3. **Train on tiles** only if inference tiles helped and you can label the tiles without cutting boxes in half. A box that straddles a tile needs the overlap or it becomes two objects (`gas-cv-counting`).

## Merge

Sliced inference double-counts the same object in the overlap. SAHI's merge is there so you do not write a second NMS badly. If you merge yourself, NMS the overlaps and document the IoU.

## Done when

Small-object AP and images/sec are both in the iteration record. A gain that doubles latency without a written gate is not shipped.
