---
name: gas-cv-pose
description: Use for /gas-cv-pose. Use when estimating body, hand, or other keypoints with Ultralytics YOLO pose or MediaPipe Tasks pose and hand landmarkers.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Pose and keypoints

Keypoints are an ordered list. The index of "left shoulder" is part of the model contract. Do not reorder it.

## Ultralytics pose

```python
from ultralytics import YOLO

model = YOLO("yolo26n-pose.pt")
results = model("image.jpg")
kps = results[0].keypoints  # x, y, conf per joint
```

COCO-pose checkpoints use the COCO 17-keypoint order. A custom skeleton needs a pose dataset (box plus `x y v` per joint) and a YAML that declares the keypoint shape and skeleton. Follow https://docs.ultralytics.com/datasets/pose/ rather than inventing the flip indices.

Horizontal flip during training must swap left and right joints (`gas-cv-augmentation`). If you skip that, both arms average into the torso.

Val metric is pose mAP (OKS), from `model.val`. Box mAP is not a substitute.

## MediaPipe Tasks

`mp.solutions.pose` is gone in MediaPipe 0.10.31 and later. Use Tasks. Download the `.task` file the guide links. The wheel does not embed every model.

```python
import mediapipe as mp
from mediapipe.tasks.python import vision

base = mp.tasks.BaseOptions(model_asset_path="pose_landmarker_lite.task")
options = vision.PoseLandmarkerOptions(base_options=base)
with vision.PoseLandmarker.create_from_options(options) as landmarker:
    mp_image = mp.Image.create_from_file("person.jpg")
    result = landmarker.detect(mp_image)
```

Docs: https://developers.google.com/edge/mediapipe/solutions/setup_python and the pose landmarker Python guide.

- Image mode is `detect`. Video mode is `detect_for_video` with a monotonic timestamp in milliseconds. Live stream needs a result callback.
- Landmarks are normalized to the image (`x`, `y` in `[0, 1]` relative to width and height). Multiply by width and height to draw.
- Hand landmarker is a different task and a different `.task` file. Do not feed hand weights to the pose landmarker.
- Visibility or presence scores below your threshold are "not observed". Do not draw them as confident joints.

## Which one

| Situation | Pick |
|---|---|
| Many people, COCO skeleton, you will fine-tune | YOLO pose |
| One person, on-device, hands or body, no training | MediaPipe Tasks |
| Custom object keypoints (parts, animals) | YOLO pose with your dataset |

## Checklist

- [ ] Joint order written down
- [ ] Flip swaps left and right
- [ ] Low-confidence joints dropped
- [ ] Video timestamps passed for MediaPipe video mode
- [ ] Pose mAP or a pixel-error on a held-out set, not a single overlay
