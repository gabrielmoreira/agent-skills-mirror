---
name: gas-cv-augmentation
description: Use for /gas-cv-augmentation. Use when augmenting images for vision training with Albumentations, including bounding boxes, masks, and keypoints, or when choosing Kornia instead.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Augmentation

Augment the training split only. Validation and test stay geometrically clean except for the model's required resize.

Package: `albumentations` 2.x. Docs: https://albumentations.ai/docs/

## Image pipeline

```python
import albumentations as A

train_tf = A.Compose([
    A.LongestMaxSize(max_size=640),
    A.PadIfNeeded(min_height=640, min_width=640, border_mode=0),
    A.HorizontalFlip(p=0.5),
    A.RandomBrightnessContrast(p=0.3),
    A.GaussianBlur(p=0.2),
])
out = train_tf(image=rgb)["image"]  # RGB uint8 in, RGB uint8 out
```

`replay` or a fixed `seed` when you need to debug one sample. Do not seed the whole epoch to a single image's seed.

## Boxes

Current bounding-box guide uses `coord_format` on `A.BboxParams`. Some older examples still say `format`. If the installed `BboxParams` raises `TypeError`, switch to the argument that version accepts. Do not pass both.

Formats: `pascal_voc` (pixel xyxy), `coco` (pixel xywh), `yolo` (normalized center xywh), `albumentations` (normalized xyxy).

```python
train_tf = A.Compose(
    [A.HorizontalFlip(p=0.5), A.RandomBrightnessContrast(p=0.2)],
    bbox_params=A.BboxParams(coord_format="yolo", label_fields=["class_labels"]),
)
result = train_tf(image=rgb, bboxes=yolo_boxes, class_labels=class_labels)
```

Spatial transforms move boxes. Pixel transforms do not. Boxes that leave the crop are dropped, so the label list can shrink. Zip labels back from `result["class_labels"]`.

Wrong `coord_format` does not always raise. It trains on boxes that point at the background. Overlay before the first epoch (`gas-cv-dataset-formats`).

## Masks and keypoints

- Masks go in `mask=` or `masks=`. Resize of masks inside your own code must be nearest-neighbor. Albumentations does this for you when the mask is an input.
- Keypoints need `keypoint_params=A.KeypointParams(...)`. A flip of a face or body must swap left and right keypoint identities, or the skeleton learns a mirrored body. Albumentations does not know your joint names. Swap them yourself after a horizontal flip, or use a transform that supports label fields for keypoints and test it.

## What not to add

- Vertical flip on street scenes, documents, or people, unless the object truly has no up.
- Heavy cutout that deletes the only object and leaves the old box.
- Augmentations on val.
- A second photometric stack inside Ultralytics `hsv_h`, `mosaic`, and `mixup` **and** Albumentations, unless you turned the Ultralytics ones off. Double augment is a silent distribution shift.

Ultralytics training already mosaics and jitters color. If you train with `model.train`, set those keys in the train call and skip a second Albumentations pipeline. Use Albumentations when you own the loop (timm, torchvision, Detectron2).

## Kornia

If the augmentation must run on GPU inside `loss.backward()`, use Kornia (`kornia.augmentation`) instead of Albumentations. Albumentations is NumPy. Do not wrap it in a custom autograd Function and expect gradients through the pixels.

## Checklist

- [ ] Train only
- [ ] Box format matches the arrays you pass
- [ ] Overlay of augmented boxes saved
- [ ] Left/right keypoints swapped if you flip
- [ ] Ultralytics built-in augments not doubled
