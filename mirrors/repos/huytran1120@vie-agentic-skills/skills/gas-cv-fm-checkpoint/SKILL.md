---
name: gas-cv-fm-checkpoint
description: Use for /gas-cv-fm-checkpoint. Use when changing a checkpoint's shape, stripping a head, or interpolating positional embeddings so a run can resume.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Checkpoint surgery

Resume of the same shape is `gas-cv-fm-distributed-train` (`dcp`). This skill is a deliberate shape change.

## Allowed edits

- Interpolate the positional embedding when the grid changes (`gas-cv-fm-patch`). Say the old grid and the new grid.
- Drop a classification head when the next run only needs the encoder (`gas-cv-fm-adaptation`).
- Map a key rename only when you print both key lists and the unmatched keys are the ones you meant to drop.

Save a new file. Do not overwrite the only copy of the old checkpoint. Record the parent id in the registry (`gas-cv-fm-continuous-training`).

A load that skips missing keys with `strict=False` and no printed list is how a run trains a random head and looks fine. Print the missing and unexpected keys. Unexpected encoder keys are a failed surgery.

## Checklist

- [ ] Parent checkpoint id kept
- [ ] Missing and unexpected keys printed
- [ ] New file, old file still loads
- [ ] A one-batch forward matches the expected token shape
