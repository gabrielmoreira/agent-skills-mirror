---
name: gas-cv-error-analysis
description: Use for /gas-cv-error-analysis. Use when breaking down an existing vision model's errors by class, object size, or slice before changing the architecture.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Error analysis

Headline mAP is the scoreboard. The table below is the work.

## Build the table

On the frozen val set, from their predict function (`gas-cv-framework-map`):

| Slice | Images or instances | Precision | Recall or AP | Notes |
|---|---:|---:|---:|---|
| each class | | | | |
| small / medium / large | | | | COCO areas: <32^2, <96^2, else, in pixels at the val resolution |
| each camera or site | | | | if that id exists |
| empty images | | false positives per image | | detection only |

Small, medium, and large are about the box area in the resized image they score, and you say which. Do not mix original-resolution area with network-input area without labeling the column.

Save 20 false positives and 20 false negatives as images with the box drawn. A spreadsheet without pictures gets misread.

## How to read it

- One class at zero: id map, or that class is absent from val. Check both before you add capacity.
- Small AP far below large AP: resolution or tiling (`gas-cv-small-objects`), not a new backbone.
- One camera bad, others fine: `gas-cv-domain-shift`.
- High recall, low precision: threshold or duplicates (`gas-cv-calibration`, NMS).
- High precision, low recall: threshold too high, or the objects are not in the label guide.

## Matching rule

A detection matches if IoU is at least the threshold you publish (0.5 is the usual operating point, 0.5:0.95 is the COCO average). One ground-truth box, one match. Say which threshold the table uses.

Classification: a confusion matrix, not only top-1. The off-diagonal cells are the slices.

## Done when

The table is in the iteration record (`gas-cv-improve-loop`) and the next hypothesis names one row, not "the model".
