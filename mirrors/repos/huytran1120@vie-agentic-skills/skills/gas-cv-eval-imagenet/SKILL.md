---
name: gas-cv-eval-imagenet
description: Use for /gas-cv-eval-imagenet. Use when reporting ImageNet-1k top-1 with a stated crop and resize, not a training-set accuracy.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# ImageNet-1k eval

`gas-cv-metrics` defines top-1. This card is the dataset protocol.

## Data

Val only. The train set is not a score. Folder layout is one directory per class. torchvision `ImageFolder` and timm expect that.

## Protocol

Say the resize and crop. A 224 center crop and a 256 center crop are different numbers. Use the transform paired with the weights (`weights.transforms()` or timm's eval transform). Do not add train augmentation.

```python
from torchvision.models import ResNet50_Weights
preprocess = ResNet50_Weights.DEFAULT.transforms()
```

Top-1 is the fraction of val images whose argmax equals the folder label. Top-5 is optional. Report both the crop and the checkpoint id.

## Checklist

- [ ] Val split only
- [ ] Crop and resize written next to the number
- [ ] Preprocess is the one shipped with the weights
- [ ] No train augmentation
