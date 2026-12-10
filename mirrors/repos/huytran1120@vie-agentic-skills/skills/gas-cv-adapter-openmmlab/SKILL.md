---
name: gas-cv-adapter-openmmlab
description: Use for /gas-cv-adapter-openmmlab. Use when an OpenMMLab config (MMDetection or MMSegmentation) is the project and improve skills need its outputs.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# OpenMMLab adapter

`gas-cv-detection` and `gas-cv-segmentation` name the libraries. This skill is the adapter for `gas-cv-error-analysis` and the other improve skills. Do not start a second training stack.

Install the `mmengine`, `mmcv`, and `mmdet` or `mmseg` versions that match each other. Use the install matrix on the OpenMMLab repo for that release.

Inference in mmdet 3:

```python
from mmdet.apis import DetInferencer
inferencer = DetInferencer(model="rtmdet_tiny_8xb32-300e_coco", weights=weights, device="cpu")
result = inferencer("image.jpg")
```

If `DetInferencer` is missing, the major version moved. Use the inference helper that version's doc shows. Map its boxes into `gas-cv-adapter-template` in original image pixels.

MMSegmentation returns a class map. Nearest-neighbor resize to the label (`gas-cv-segmentation-training`). The config's `data_preprocessor` is the preprocess. Do not add another.

## Checklist

- [ ] Matching mmengine, mmcv, and task package
- [ ] Inference API from that version's docs
- [ ] Pixels are original-image coordinates
- [ ] Config preprocess is the only preprocess
