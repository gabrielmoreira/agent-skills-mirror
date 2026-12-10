---
name: gas-cv-detector-training
description: Use for /gas-cv-detector-training. Use when changing how a detector assigns boxes, computes its loss, or suppresses duplicates.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Detector training internals

`gas-cv-detection` chooses the library. This skill is the assignment, the loss, and NMS. Change one of them per run (`gas-cv-ablations`).

## Assignment

Each ground-truth box is matched to predictions before the loss. Anchor-based heads match to anchor boxes. Anchor-free heads (FCOS-style) match to points in the feature map. YOLO-style heads in current Ultralytics use a task-aligned assigner in their code (`ultralytics/utils/tal.py` in recent releases). Read the file in the version you pinned. Do not copy a function signature from memory.

If you change the assigner, positive count per image will change. Log it. A loss that drops because every prediction became negative is not learning.

## Loss

Common pieces, library-dependent:

- Box: CIoU or DFL on the distances to the sides. Do not add a second box loss on top of the library's.
- Class: binary cross-entropy or varifocal. Softmax over classes is the wrong head for multi-label detection.
- Objectness: only if that head still has it. Some heads folded objectness into class scores.

## NMS

Greedy NMS is the default. Soft-NMS and weighted boxes fusion (WBF) change the score of overlaps. They are eval-time or fuse-time tools. Turn them on in val and in deploy together, or the threshold you picked is meaningless (`gas-cv-calibration`).

## Checklist

- [ ] One change: assigner, loss, or NMS
- [ ] Positive-sample count logged
- [ ] Val protocol matches deploy NMS
- [ ] Class ids unchanged
