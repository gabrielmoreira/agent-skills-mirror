---
name: gas-cv-dataset-formats
description: Use for /gas-cv-dataset-formats. Use when reading or converting COCO, YOLO, or Pascal VOC annotations, writing an Ultralytics data YAML, or checking that boxes survived a format change.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# COCO, YOLO, and VOC

Write a checker that draws 20 random boxes after every conversion. A green training log does not prove the coordinates.

## YOLO detection (Ultralytics)

Directory layout:

```text
dataset/
  images/train/  images/val/
  labels/train/  labels/val/
  data.yaml
```

One `.txt` per image, same stem. Each line:

```text
class x_center y_center width height
```

All four numbers are normalized by image width and height, range `[0, 1]`. Class ids are `0..nc-1` and match `names` order.

`data.yaml`:

```yaml
path: /absolute/or/relative/dataset
train: images/train
val: images/val
names:
  0: helmet
  1: person
```

Docs: https://docs.ultralytics.com/datasets/detect/

Pose adds keypoints after the box: `x y v` per point, `v` in `{0, 1, 2}`. Use the pose dataset page for the keypoint count. Do not reuse a detection label file for a pose model.

## COCO

JSON with `images`, `annotations`, `categories`.

- Box is `[x_min, y_min, width, height]` in pixels.
- `category_id` is the id in `categories`, which often starts at 1. YOLO class index is not that id until you map it.
- Segmentation is a polygon list or RLE. `iscrowd` changes the RLE meaning.
- Official tools: `pycocotools`.

## Pascal VOC

XML per image. `bndbox` is `xmin, ymin, xmax, ymax` in pixels, 1-based in the original VOC convention. Check the exporter. A one-pixel shift is common when a tool writes 0-based values into a 1-based reader.

## Conversion

Prefer the tool's own export (CVAT, Label Studio, Roboflow) into YOLO when the trainer is Ultralytics.

When you already have COCO and need YOLO:

1. Map `category_id` to a dense `0..nc-1` list and save the map.
2. Convert `xywh` pixels to normalized center form:

```python
def coco_box_to_yolo(box, img_w, img_h):
    x, y, w, h = box
    cx = (x + w / 2) / img_w
    cy = (y + h / 2) / img_h
    return cx, cy, w / img_w, h / img_h
```

3. Drop boxes with `w <= 0` or `h <= 0`, and boxes that fall fully outside the image.
4. Write one line per instance. Skip crowd annotations unless you meant to train on them.

FiftyOne (`pip install fiftyone`) can import COCO and export a YOLO dataset type. Use its dataset types rather than a one-off script when the set is large. After export, still draw samples.

## Checker

```python
import cv2
x1 = int((cx - w / 2) * img_w)
y1 = int((cy - h / 2) * img_h)
x2 = int((cx + w / 2) * img_w)
y2 = int((cy + h / 2) * img_h)
cv2.rectangle(bgr, (x1, y1), (x2, y2), (0, 255, 0), 2)
```

If boxes sit on the wrong object, the format is wrong (`xywh` treated as `xyxy`, or class ids shifted). Fix the converter. Do not train.

## Checklist

- [ ] Class map saved next to the yaml
- [ ] Image stem matches label stem
- [ ] Normalized YOLO values are inside `[0, 1]`
- [ ] Val images are not in train
- [ ] 20 overlays looked at by a person
