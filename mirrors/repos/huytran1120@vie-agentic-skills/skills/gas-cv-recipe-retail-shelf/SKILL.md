---
name: gas-cv-recipe-retail-shelf
description: Use for /gas-cv-recipe-retail-shelf. Use when detecting products or gaps on a store shelf from a camera facing the shelf.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Retail shelf

A facing camera, a planogram, and the question "what is missing or misplaced". This is the retail pack. Do not also start a second retail domain skill.

## Order

1. Fix the camera so the shelf is a plane. A homography or a fixed mount beats a model (`gas-cv-pnp-pose` if you have a known shelf size).
2. Detect products with boxes (`gas-cv-detection`). SKU classification is a crop classifier (`gas-cv-classification`) only after the box is right.
3. Small packs on the back row are `gas-cv-small-objects`. Tile before you change the backbone.
4. Compare detections to the planogram. The product metric is wrong-SKU rate and empty-facing rate, not only mAP.
5. A new store lighting is `gas-cv-domain-shift`. Recalibrate the threshold (`gas-cv-calibration`).

## Split

Shelves from the same photo must not be both train and val. Split by store or by capture visit.

## Checklist

- [ ] Camera geometry or a fixed mount is documented
- [ ] Planogram comparison is the reported number
- [ ] Val is another visit or another store
- [ ] Empty facings are a class or a rule, not ignored
