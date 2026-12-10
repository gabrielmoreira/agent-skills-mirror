---
name: gas-cv-fm-patch
description: Use for /gas-cv-fm-patch. Use when choosing the patch size and positional embedding for an in-house vision transformer.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Patch and position

`gas-cv-fm-architecture` names the family. `gas-cv-fm-pretraining` names the objective. This skill is the patch.

## Choose

Patch size sets the token count. A 16 pixel patch on a 224 image is 196 tokens plus the class token. A patch of 8 is four times the tokens and is not a free accuracy knob. Write patch, resolution, and the resulting token count in the family yaml.

Positional embeddings match that grid. If you change resolution, interpolate the position table in `gas-cv-fm-checkpoint`. Do not silently reuse a 14 by 14 table on a 16 by 16 grid.

## Check

One image, one forward, print the token shape before the first multi-node job. A mismatch here becomes a hang or a nonsense loss later (`gas-cv-fm-stability`).

## Checklist

- [ ] Patch, resolution, and token count are in the family yaml
- [ ] Position table matches the grid
- [ ] A single-image forward printed the token shape
- [ ] A resolution change goes through checkpoint surgery
