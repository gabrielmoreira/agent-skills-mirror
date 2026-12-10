---
name: gas-cv-detection
description: Use for /gas-cv-detection. Use when detecting objects with bounding boxes using Ultralytics YOLO, Detectron2, MMDetection, or Grounding DINO.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Object detection

Default for a new project is Ultralytics YOLO26. Use Detectron2 or MMDetection when you need that model zoo. Use Grounding DINO when the user has text prompts and no labeled set.

## Ultralytics YOLO26

```bash
pip install -U ultralytics
```

```python
from ultralytics import YOLO

model = YOLO("yolo26n.pt")  # n, s, m, l, x
results = model("image.jpg")  # list of Results
for r in results:
    boxes = r.boxes  # xyxy, conf, cls
```

```bash
yolo predict model=yolo26n.pt source=image.jpg
yolo train model=yolo26n.pt data=data.yaml epochs=100 imgsz=640
yolo val model=runs/detect/train/weights/best.pt data=data.yaml
```

YOLO26 keeps a one-to-many head (NMS, the default) and a one-to-one head (`nms=False` on predict, val, or export). Do not mix the two when you compare mAP. Docs: https://docs.ultralytics.com/models/yolo26

Oriented boxes, including ones that are not on a map: `yolo26n-obb.pt` and the OBB dataset format for the version you pin (four corners or xywhr, normalized). Do not force axis-aligned labels into an OBB model. Aerial tiles, GeoTIFF, and a geographic split stay in `gas-cv-aerial`. There is no second rotated-box skill.

Open-vocabulary detection is the Grounding DINO section below. A text prompt and no labeled set is that path, not a new command. If the installed Ultralytics package ships a World or YOLOE weight, use the file its docs name. Do not invent `yolo26n-world.pt`.

Train details live in `gas-cv-training`. Dataset YAML lives in `gas-cv-dataset-formats`.

Results fields agents actually need:

- `r.boxes.xyxy`, `r.boxes.conf`, `r.boxes.cls`
- `r.masks` only on a segment model
- `r.keypoints` only on a pose model

Calling `.masks` on a detect model is `None`. Check the task.

## Grounding DINO (text prompts)

Transformers checkpoint, for example `IDEA-Research/grounding-dino-tiny`. The post-process helper's argument names have changed across Transformers releases (`threshold` versus `box_threshold`). Read the docstring of the installed `post_process_grounded_object_detection` before shipping a call.

```python
from transformers import AutoProcessor, AutoModelForZeroShotObjectDetection
import torch

model_id = "IDEA-Research/grounding-dino-tiny"
processor = AutoProcessor.from_pretrained(model_id)
model = AutoModelForZeroShotObjectDetection.from_pretrained(model_id)
text = "a helmet. a person."
inputs = processor(images=pil_image, text=text, return_tensors="pt")
with torch.inference_mode():
    outputs = model(**inputs.to(model.device))
```

Text queries are lower case and end with a period in the Grounding DINO examples. Confirm on the model card. This is zero-shot. It is not a substitute for `model.val` mAP on your classes until you measure it.

Open-vocabulary detection at web scale is the same task. OWLv2 (Minderer, Gritsenko, and Houlsby, 2023, https://arxiv.org/abs/2306.09683) self-trains boxes on image-text pairs and filters the pseudo-labels. If you do that, keep the human-labeled val set out of the pseudo-label pool (`gas-cv-auto-label`). Do not add a second detection skill for it.

## Detectron2

Install from the official repo, matching your torch and CUDA. There is no universal PyPI wheel.

```bash
pip install 'git+https://github.com/facebookresearch/detectron2.git'
```

```python
from detectron2.config import get_cfg
from detectron2.engine import DefaultPredictor
from detectron2 import model_zoo

cfg = get_cfg()
cfg.merge_from_file(model_zoo.get_config_file("COCO-Detection/faster_rcnn_R_50_FPN_3x.yaml"))
cfg.MODEL.WEIGHTS = model_zoo.get_checkpoint_url("COCO-Detection/faster_rcnn_R_50_FPN_3x.yaml")
cfg.MODEL.ROI_HEADS.SCORE_THRESH_TEST = 0.5
predictor = DefaultPredictor(cfg)
outputs = predictor(bgr)  # Detectron2's default predictor expects BGR
```

`DefaultPredictor` is BGR. That is the exception to the usual "models want RGB" rule. Do not convert twice.

Training uses their `DefaultTrainer` and a registered dataset. Follow the current Detectron2 "use custom datasets" doc. Do not invent a `cfg` key.

## MMDetection

OpenMMLab installs are version-locked (`mmengine`, `mmcv`, `mmdet`). Use the install matrix on https://github.com/open-mmlab/mmdetection for the version you pin.

Inference in mmdet 3 uses `DetInferencer`:

```python
from mmdet.apis import DetInferencer
inferencer = DetInferencer(model="rtmdet_tiny_8xb32-300e_coco", device="cpu")
result = inferencer("image.jpg")
```

If that import fails, the installed major version moved. Open that version's inference doc. Do not keep stacking old `init_detector` snippets.

## Checklist

- [ ] Task file matches the head (detect vs seg vs pose vs obb)
- [ ] Class names in the YAML match the label ids
- [ ] Score threshold recorded with the metric
- [ ] Val mAP from `gas-cv-metrics`, not a visual demo
- [ ] One framework owns training
