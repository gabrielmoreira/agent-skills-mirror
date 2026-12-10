---
name: gas-cv-metrics
description: Use for /gas-cv-metrics. Use when evaluating computer vision models with IoU, mAP, precision, recall, mIoU, or classification top-1, including Ultralytics val output.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Vision metrics

Report the metric that matches the task. Accuracy on a detector is the wrong number.

## Intersection over union

For boxes or masks:

```text
IoU = area(intersection) / area(union)
```

A prediction matches a ground-truth object at a threshold (commonly 0.5). A second prediction on the same object is a false positive.

## Detection

- **Precision:** matched predictions / all predictions.
- **Recall:** matched ground truth / all ground truth.
- **AP:** area under the precision-recall curve for one class.
- **mAP@0.5:** mean AP at IoU 0.5.
- **mAP@0.5:0.95:** COCO primary metric, mean AP across IoU 0.50 to 0.95 step 0.05. This is the number to compare with COCO papers.
- **mAP@0.5** is the number operators often watch. Say which one you mean.

Ultralytics:

```python
metrics = model.val(data="data.yaml", split="val")
print(metrics.box.map)    # mAP@0.5:0.95
print(metrics.box.map50)  # mAP@0.5
```

Confirm attribute names on the installed version if this raises. The val table in the log is the source of truth. Docs: https://docs.ultralytics.com/modes/val

Per-class AP matters more than the mean when one class dominates.

## Segmentation

- Instance: mask AP (COCO-style), same idea as boxes on mask IoU.
- Semantic: **mIoU**, the mean of per-class IoU, usually ignoring unlabeled pixels. Pixel accuracy hides a rare class. Report mIoU and the worst class.

## Classification

- Top-1 and, for fine-grained sets, top-5.
- Confusion matrix. A high accuracy with a collapsed rare class is a failed model for that class.
- Calibration (reliability) if a threshold will gate an action.

## Pose

OKS (object keypoint similarity) is the COCO pose match function. Ultralytics pose val reports pose mAP. Do not score pose with box mAP alone.

## Rules

- Compute metrics on **val** while tuning and on **test** once at the end.
- Confidence threshold and IoU threshold are part of the result. Publish them.
- A single image with a drawn box is a qualitative check, not mAP.
- Do not compare mAP across different class sets or image sizes as if they were the same benchmark.
- If the test set has fewer than about 20 instances of a class, say the AP is unstable.

## Failure reading

| Symptom | Look at |
|---|---|
| High precision, low recall | Threshold too high, or missed small objects |
| Low precision, high recall | Too many false boxes, NMS or threshold too loose |
| Train loss down, val mAP flat | Overfit, leakage, or augments that do not match deployment |
| One class at 0 AP | Id map off by one, or no val instances |

## Checklist

- [ ] The split is named
- [ ] Train augmentation is off for the number you quote
- [ ] The metric matches the task (mAP is not a count)
- [ ] A failure row in the table was checked before the architecture changes

