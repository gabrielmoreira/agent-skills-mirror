---
name: gas-cv-classification
description: Use for /gas-cv-classification. Use when training or running image classification with timm or torchvision, including pretrained backbones and a replaced classification head.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Image classification

Use this for one label (or a known multi-label set) per image. If you need boxes, switch to `gas-cv-detection`.

## torchvision (known weights API)

```python
from torchvision.models import resnet50, ResNet50_Weights
import torch.nn as nn

weights = ResNet50_Weights.DEFAULT
model = resnet50(weights=weights)
model.fc = nn.Linear(model.fc.in_features, num_classes)
preprocess = weights.transforms()
```

`preprocess` expects a PIL or tensor in the layout those weights document (RGB). Do not feed BGR OpenCV arrays through it.

Docs: https://docs.pytorch.org/vision/stable/models.html

## timm

```bash
pip install timm
```

```python
import timm

model = timm.create_model("resnet50", pretrained=True, num_classes=num_classes)
cfg = timm.data.resolve_model_data_config(model)
train_tf = timm.data.create_transform(**cfg, is_training=True)
eval_tf = timm.data.create_transform(**cfg, is_training=False)
```

`num_classes` replaces the head. `pretrained=True` downloads ImageNet weights. Pick the variant from `timm.list_models("*vit*", pretrained=True)` rather than inventing a name.

Docs: https://huggingface.co/docs/timm/

## Train loop sketch

- Dataset returns `(image_tensor, label_index)`.
- Loss: `torch.nn.CrossEntropyLoss` for mutually exclusive classes.
- Multi-label: `BCEWithLogitsLoss` and sigmoid at eval. Do not use softmax and cross-entropy for multi-label.
- Freeze all but `fc` / the timm head for a few epochs on a small set, then unfreeze (`gas-cv-training`).
- Metric: top-1 on val (`gas-cv-metrics`).

```python
import torch.nn.functional as F
logits = model(batch)          # do not softmax before CrossEntropyLoss
loss = F.cross_entropy(logits, targets)
```

## Inference

```python
model.eval()
with torch.inference_mode():
    pred = model(preprocess(pil_image).unsqueeze(0)).argmax(dim=1)
```

Keep a class index to name list in the checkpoint bundle. An argmax without names is not a result you can serve.

## Checklist

- [ ] Head width equals the number of classes
- [ ] Preprocess is the one paired with the weights
- [ ] Train augments are not applied at eval
- [ ] BGR never enters the model
- [ ] Val top-1 reported with the class count
