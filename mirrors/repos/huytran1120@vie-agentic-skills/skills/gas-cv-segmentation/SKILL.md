---
name: gas-cv-segmentation
description: Use for /gas-cv-segmentation. Use when predicting or training semantic or instance segmentation masks, including Ultralytics segment models and Segment Anything (SAM and SAM 2).
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Segmentation

Decide which problem you have:

| Kind | Output | Train? |
|---|---|---|
| Instance | One mask per object, plus a class | Yes, unless you only prompt SAM |
| Semantic | One class id per pixel | Yes |
| Prompted | A mask for points, a box, or a scribble | SAM / SAM 2, often no training |

## Ultralytics instance and semantic

```python
from ultralytics import YOLO

model = YOLO("yolo26n-seg.pt")
results = model("image.jpg")
masks = results[0].masks  # None if this is not a segment weight
```

YOLO26 also ships semantic and depth heads that older YOLO files do not. Check the model table on https://docs.ultralytics.com/models/yolo26 before assuming a filename. Train with a segment dataset (polygon labels), not a box-only label folder.

Mask metrics: `gas-cv-metrics` (mask AP or mIoU). Pixel accuracy is not enough.

## SAM 2

Do not `pip install sam2` and assume you got Meta's package. That PyPI project name has belonged to a third-party upload. Two supported routes:

1. **Transformers** (preferred for most agents): model ids `facebook/sam2.1-hiera-tiny`, `small`, `base-plus`, `large`. Load with the class the model card names (`Sam2Model` and processor, or `pipeline("mask-generation", model=...)`). The card is the API. Re-read it for the installed Transformers version.
2. **Official repo** https://github.com/facebookresearch/sam2 :

```bash
git clone https://github.com/facebookresearch/sam2.git
pip install -e ./sam2
```

Needs Python >= 3.10 and a current PyTorch. CUDA extension build failure is documented as non-fatal for most mask quality. Then:

```python
from sam2.sam2_image_predictor import SAM2ImagePredictor

predictor = SAM2ImagePredictor.from_pretrained("facebook/sam2.1-hiera-large")
```

`set_image` then `predict` with point or box prompts. Video uses the video predictor in that repo, not the image predictor in a loop with no memory.

SAM does not assign your class names. It returns a mask for a prompt. Pair it with a detector (`gas-cv-detection`) when you need "helmet" rather than "object under this box".

## Training masks

- Instance polygons in COCO or YOLO-seg. Rasterize with the same image size you train.
- Semantic PNG labels: palette or single-channel ids. Resize with nearest neighbor only (`gas-cv-io-preprocess`).
- Ignore index (often 255) must match the loss. A ignore pixel counted as a class tanks mIoU.

Detectron2 and MMDetection instance models follow `gas-cv-detection` install rules. Use their mask configs (`Mask R-CNN`, `RTMDet-Ins`). Do not switch the config to a box model and still read `pred_masks`.

## Checklist

- [ ] Instance vs semantic vs prompted is named
- [ ] SAM package is Transformers or the official clone, not an unverified `sam2` wheel
- [ ] Mask resize is nearest
- [ ] Class ids for semantic maps are documented
- [ ] Metric is mask AP or mIoU
