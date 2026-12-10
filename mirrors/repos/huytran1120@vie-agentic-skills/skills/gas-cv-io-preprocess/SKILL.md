---
name: gas-cv-io-preprocess
description: Use for /gas-cv-io-preprocess. Use when reading or writing images and video, converting BGR and RGB, resizing, normalizing, or preprocessing tensors with OpenCV, Pillow, torchvision, or Kornia.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Image and video I/O

The bug that wastes a training run is a color or scale mismatch between the loader and the model.

## Install

```bash
pip install "opencv-python>=4.10,<5" "numpy>=1.26" Pillow
```

Servers and containers: `opencv-python-headless` instead of `opencv-python`. Do not install both. They overwrite the same `cv2` module.

## Read and color

```python
import cv2
from PIL import Image

bgr = cv2.imread("frame.png", cv2.IMREAD_COLOR)  # None if the path is wrong
if bgr is None:
    raise FileNotFoundError("frame.png")
rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)

pil = Image.open("frame.png").convert("RGB")  # Pillow is RGB
```

- OpenCV is BGR. Pillow, torchvision, and Hugging Face processors are RGB.
- `cv2.imread` of a missing file returns `None`. It does not raise.
- EXIF orientation: Pillow `ImageOps.exif_transpose` before training, or labels will not match the pixels you think you have.
- Alpha: drop or composite on purpose. A four-channel PNG fed to a three-channel net is a shape error, not a model bug.

## Video

```python
cap = cv2.VideoCapture("clip.mp4")
if not cap.isOpened():
    raise RuntimeError("cannot open clip.mp4")
ok, frame = cap.read()
cap.release()
```

`frame` is BGR. For cameras and RTSP, use `gas-cv-realtime-camera` (threaded grab, drop stale frames). Do not call `VideoCapture.read` in a tight loop and also draw UI on the same thread if latency matters.

Write video with an explicit fourcc and size:

```python
writer = cv2.VideoWriter("out.mp4", cv2.VideoWriter_fourcc(*"mp4v"), 30.0, (width, height))
```

`width, height` is the frame size, not `(height, width)`.

## Resize and normalize

- Match the model's contract. Ultralytics letterboxes to `imgsz` and keeps aspect. A naive squash changes boxes and keypoints.
- Interpolation: `cv2.INTER_AREA` down, `cv2.INTER_LINEAR` or `INTER_CUBIC` up. `INTER_NEAREST` for label masks so class ids stay integers.
- torchvision weights carry their own preprocess. Use it.

```python
from torchvision.models import ResNet50_Weights
weights = ResNet50_Weights.DEFAULT
preprocess = weights.transforms()  # resize, crop, RGB mean and std
```

Do not also divide by 255 if that transform already scales to `[0, 1]`.

## Kornia (GPU, differentiable)

Use Kornia when the augment or warp must stay in the autograd graph. Albumentations is the NumPy/CPU pipeline (`gas-cv-augmentation`).

```python
import torch
from kornia.utils import image_to_tensor
from kornia.geometry.transform import resize

rgb_uint8 = rgb  # HxWx3 from the conversion above
x = image_to_tensor(rgb_uint8, keepdim=False).float() / 255.0  # 1x3xHxW
y = resize(x, (224, 224))
```

Kornia tensors are `BxCxHxW` RGB float, not OpenCV BGR uint8.

## Checklist

- [ ] Missing files raise
- [ ] Color order documented on the tensor
- [ ] Mask resize is nearest
- [ ] Train and serve call the same function
- [ ] Headless OpenCV on servers
- [ ] Sample pixel max is 255 or 1, not both by accident
