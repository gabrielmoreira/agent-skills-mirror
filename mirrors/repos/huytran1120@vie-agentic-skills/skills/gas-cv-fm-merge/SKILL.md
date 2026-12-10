---
name: gas-cv-fm-merge
description: Use for /gas-cv-fm-merge. Use when averaging or merging two fine-tuned vision checkpoints that share an architecture.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Model merging

EMA during one training run is `gas-cv-ema`. This skill combines two finished checkpoints.

## Rules

Same architecture, same key names. If the keys differ, stop and use `gas-cv-fm-checkpoint`. Do not average a ViT with a ResNet.

A linear average of the two state dicts is the first merge. Weight the average only when you write the two coefficients down. Task-arithmetic and TIES-style methods exist in libraries such as `mergekit`. Use the function that version documents. If the import fails, stay with the linear average you can read.

The merge is a new checkpoint id. It is not promoted until the same eval suite passes (`gas-cv-fm-evaluation`). A merge that helps one slice and breaks another is a result you report, not an automatic ship (`gas-cv-significance`).

## Checklist

- [ ] Key names match
- [ ] Coefficients recorded
- [ ] New checkpoint id
- [ ] Suite compared to both parents
