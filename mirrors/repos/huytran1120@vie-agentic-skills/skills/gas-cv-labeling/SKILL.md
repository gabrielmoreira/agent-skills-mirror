---
name: gas-cv-labeling
description: Use for /gas-cv-labeling. Use when collecting or labeling images for computer vision with CVAT, Label Studio, Roboflow, or a class and box schema.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Dataset collection and labeling

A model cannot outgrow its label rules. Write the rules before the first box.

## Schema first

- Class list with definitions and lookalike negatives ("helmet" vs "hood").
- Geometry: box, polygon, mask, keypoint, or OCR line.
- Minimum box size in pixels at the training resolution.
- What is ignored (motion blur, tiny distant objects, reflections).
- Who may appear in the images, and whether identity is in scope (`gas-cv-faces`).

One object, one annotation. Class names, parents, and exclusive groups are `gas-cv-label-ontology`. Do not invent classes mid-project without a version bump of that spec. Agreement between labelers is `gas-cv-labeler-qa`.

## Tools

| Tool | Use when | Export |
|---|---|---|
| [CVAT](https://github.com/cvat-ai/cvat) | Self-hosted video and interpolation | COCO 1.0, YOLO, VOC, CVAT XML |
| [Label Studio](https://github.com/HumanSignal/label-studio) | Mixed projects, already in the org | COCO, YOLO, VOC via the export menu for the labeling config |
| [Roboflow](https://roboflow.com) | Hosted versions and a quick YOLO export | Versioned YOLO, COCO, VOC |

Install Label Studio locally with `pip install label-studio` and `label-studio start` when you want a local server. CVAT is the Docker compose from their repo, not a one-file pip app. Roboflow is a hosted account. Do not scrape their UI.

## Labeling practice

- Guidelines page with three picture examples per class.
- Second pass on a sample (agreement). If two people disagree, the guideline is unfinished.
- Video: interpolate, then correct. Do not label every frame by hand and also sample adjacent frames into both train and val.
- Keep original file names stable. Renaming after export breaks the split file.
- Store the export **and** the tool's native project backup.

## Quality gate before conversion

- Class histogram. A class with 5 boxes will not produce a meaningful AP.
- Boxes with zero area, or coordinates outside the image.
- Images with no labels, if the task requires negatives. Empty images are valid negatives for detection. They are not valid for a classifier that assumes one class.
- Spot-check 50 random images after every export. Conversion bugs (shifted classes, xywh vs xyxy) look like a bad model.

## Split

Split by video, site, or capture session. Write the list of file stems to `splits/train.txt` and `splits/val.txt` before augmentation. Augmentation never crosses the split.

Then convert with `gas-cv-dataset-formats`.

## Checklist

- [ ] The ontology version is written (`gas-cv-label-ontology`)
- [ ] A second pass exists or is scheduled (`gas-cv-labeler-qa`)
- [ ] The split file is by video or site, before augmentation
- [ ] Fifty images were checked after export

