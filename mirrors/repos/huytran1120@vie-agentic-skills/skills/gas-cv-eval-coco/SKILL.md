---
name: gas-cv-eval-coco
description: Use for /gas-cv-eval-coco. Use when scoring detection or instance segmentation on COCO with pycocotools or an equivalent COCO eval.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# COCO eval

The headline is mAP at IoU 0.50:0.95 (`gas-cv-metrics`). This card is the COCO protocol.

```python
from pycocotools.coco import COCO
from pycocotools.cocoeval import COCOeval
coco = COCO(gt_json)
coco_dt = coco.loadRes(dt_json)
ev = COCOeval(coco, coco_dt, iouType="bbox")  # or "segm"
ev.evaluate(); ev.accumulate(); ev.summarize()
```

`dt_json` is a list of `{image_id, category_id, bbox, score}` with COCO bbox as xywh pixels and `category_id` values from the GT json, not a remapped 0-based id unless you also remapped GT. That mismatch zeros a class.

Ultralytics `model.val(data="coco.yaml")` is acceptable if you say so and you did not change the class map. Do not compare that number to a pycocotools run on a different split.

Use val2017 or the split you name. Do not score train2017.

## Checklist

- [ ] iouType is bbox or segm, stated
- [ ] category ids match the GT file
- [ ] bbox is xywh in pixels
- [ ] Split name is in the report
