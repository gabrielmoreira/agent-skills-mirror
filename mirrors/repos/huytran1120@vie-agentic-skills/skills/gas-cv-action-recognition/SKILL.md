---
name: gas-cv-action-recognition
description: Use for /gas-cv-action-recognition. Use when classifying an action in a short video clip with a 3D or video model.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Action recognition

One label for a clip, not a box. Localization in time is `gas-cv-temporal-detection`.

## Clip

Sample a fixed number of frames with a fixed stride. Record both. A model trained on 16 frames at stride 4 is not a model you can feed 8 consecutive frames and call the same.

torchvision video weights carry the transform:

```python
from torchvision.models.video import r3d_18, R3D_18_Weights
weights = R3D_18_Weights.DEFAULT
model = r3d_18(weights=weights)
preprocess = weights.transforms()
```

The tensor layout for these models is time in the dimension the transform documents. Do not guess NCHW versus NCTHW. Print one tensor shape before you train.

## Split

By video, not by clip (`gas-cv-video-data`). Two clips from one video in train and val leak the action.

## Checklist

- [ ] Frame count and stride recorded
- [ ] Transform is the weights' transform
- [ ] Split by video id
- [ ] Top-1 on val clips, not on train
