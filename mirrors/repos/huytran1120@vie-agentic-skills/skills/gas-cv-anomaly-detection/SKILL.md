---
name: gas-cv-anomaly-detection
description: Use for /gas-cv-anomaly-detection. Use when an existing line or scene should flag defects from mostly normal images, without treating a one-class detector as a finished anomaly model.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Anomaly and defects

Use this when the product is "not the normal part", and you have many good images and few defects. If you have boxes for several defect classes, that is `gas-cv-detection`.

## What to measure

AUROC or F1 on a held-out set that includes real defects. Accuracy is useless when almost every image is normal. The threshold is fit on a calibration split, not on the test defects (`gas-cv-calibration`).

## A baseline you can code

Embed normal images with a frozen encoder (`gas-cv-vision-language` or their backbone). A test image is the distance from its embedding to the nearest normal, or to the normal mean. Fit the threshold on calibration normals plus any defects you may use for that split.

```python
import torch
import torch.nn.functional as F
bank = F.normalize(normal_embeddings, dim=-1)  # NxD
query = F.normalize(embedding, dim=-1)
dist = 1 - (bank @ query).max()
```

This misses defects that do not move the embedding. Say so. A patched reconstruction or a library such as anomalib is the next step only after this baseline is recorded. Pin anomalib and follow its docs for that version. The engine class names have changed across releases. Do not copy a year-old `Engine` snippet.

## Data

Normal images in the bank must be the same camera and lighting as production (`gas-cv-domain-shift`). A bank built on studio shots will flag every factory frame as a defect.

Do not put the test defects in the bank.

## Done when

The note has the normal count, the defect count, the metric, the threshold split, and whether the simple distance already meets the gate.
