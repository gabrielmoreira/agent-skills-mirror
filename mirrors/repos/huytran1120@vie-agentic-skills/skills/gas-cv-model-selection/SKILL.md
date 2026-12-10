---
name: gas-cv-model-selection
description: Use for /gas-cv-model-selection. Use when choosing a computer vision library or open model for a task, including OpenCV, Ultralytics YOLO, Detectron2, MMDetection, SAM, CLIP, DINOv2, timm, torchvision, MediaPipe, OCR, depth, or an export runtime.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Choose the vision tool

Pick one primary library. Add a second only for labeling, export, or a measured gap.

## Decision checklist

1. **Output:** class, boxes, masks, keypoints, text, tracks, depth, embeddings, or an open-vocabulary answer.
2. **Data:** pretrained zero-shot, or a labeled set you can train.
3. **Latency and device:** CPU laptop, GPU server, Raspberry Pi, Jetson.
4. **License and install weight:** pip wheel versus a from-source CUDA build (Detectron2, MMDetection, official SAM 2).
5. **What the repo already imports.** Stay on that stack unless it cannot do the task.

## Task map

| Need | Start with | Skill |
|---|---|---|
| Resize, color, contours, calibration, no learned model | OpenCV (`opencv-python`) | `gas-cv-opencv` |
| Boxes, real-time, fine-tune on your labels | Ultralytics YOLO26 (`ultralytics`) | `gas-cv-detection` |
| Boxes, research config, COCO-style training | MMDetection or Detectron2 | `gas-cv-detection` |
| Boxes from a text prompt, no new labels | Grounding DINO via Transformers | `gas-cv-detection` |
| Image class, transfer learning | `timm` or `torchvision` | `gas-cv-classification` |
| Masks from boxes or points | SAM 2 via Transformers (see `gas-cv-segmentation`) | `gas-cv-segmentation` |
| Semantic or instance training | YOLO26-seg, or MMDet / Detectron2 | `gas-cv-segmentation` |
| Body or hand keypoints on device | MediaPipe Tasks, or YOLO26-pose | `gas-cv-pose` |
| Printed or scene text | PaddleOCR 3, else EasyOCR or Tesseract | `gas-cv-ocr` |
| Face box or landmarks | MediaPipe Tasks | `gas-cv-faces` |
| Face embedding match on an enrolled gallery | InsightFace, after detection | `gas-cv-faces` |
| IDs across frames | `supervision` + `trackers` ByteTrack | `gas-cv-tracking` |
| Relative or metric depth | Depth Anything V2 in Transformers | `gas-cv-depth-pointcloud` |
| Point cloud filter or registration | Open3D | `gas-cv-depth-pointcloud` |
| Image-text embeddings | CLIP or OpenCLIP | `gas-cv-vision-language` |
| Frozen visual features | DINOv2 | `gas-cv-vision-language` |
| Caption, VQA, open answer | A current vision-language checkpoint | `gas-cv-vision-language` |
| GPU-native augments inside a training step | Kornia, else Albumentations on CPU/NumPy | `gas-cv-augmentation` |
| Ship off PyTorch | ONNX first, then TensorRT, OpenVINO, CoreML, or TFLite | `gas-cv-export-runtimes` |

## Defaults that are usually right

- **New detection project:** `pip install ultralytics` and `YOLO("yolo26n.pt")`. Scales are `n`, `s`, `m`, `l`, `x`. Pose, seg, cls, and obb use suffixes such as `yolo26n-pose.pt`. Confirm the filename on https://docs.ultralytics.com/models/yolo26.
- **Do not** `pip install sam2` expecting Meta SAM 2. That PyPI name has been a third-party package. Prefer Transformers `facebook/sam2.1-hiera-*`, or clone https://github.com/facebookresearch/sam2 and `pip install -e .`.
- **MediaPipe:** `mp.solutions` was removed in 0.10.31+. Use Tasks (`mp.tasks.vision`).
- **Detectron2 and MMDetection** are worth it when you need their model zoo and custom heads. They are the wrong first install for a weekend detector.
- **Classical CV** when the cue is color, shape, or a calibration target. A network is not required.

## Refuse a stack when

- The install needs a CUDA compiler the machine does not have, and a wheel exists for the same task.
- Two detection frameworks would both be trained. Pick one and export.
- The request is covert face identification or scraping faces to name people. Detection on data the operator may use is in `gas-cv-faces`.

## Train your own encoder

If the goal is an in-house backbone you will keep training, do not start by picking YOLO. Open `gas-cv-foundation-flywheel` and `foundation/ENGAGE.md`. YOLO, SAM, and CLIP stay the downstream or teacher tools.

## After the choice

Write down: task, package, version pin, weight file, input size, and the metric you will report. Then open that one skill.

## Checklist

- [ ] The output type is named (boxes, masks, text, or something else)
- [ ] The package and weight file exist in the version you pin
- [ ] The metric you will report is named before training
- [ ] An in-house encoder goes to the flywheel, not to a YOLO default

