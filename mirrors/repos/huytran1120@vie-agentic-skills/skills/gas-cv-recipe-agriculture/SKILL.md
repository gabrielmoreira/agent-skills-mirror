---
name: gas-cv-recipe-agriculture
description: Use for /gas-cv-recipe-agriculture. Use when detecting fruit, plants, weeds, or disease spots in field or greenhouse images.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Agriculture

A crop, a camera on a vehicle or a pole, and a label that is a plant part or a symptom. Not a yield promise.

## Order

1. Say the unit: one fruit, one leaf, one plot. The metric follows the unit (`gas-cv-counting` for fruit counts, `gas-cv-detection` for boxes, `gas-cv-segmentation` for disease area).
2. Field light changes all day. Treat time of day as `gas-cv-domain-shift`. A model fit at noon can fail at dusk. Measure that slice.
3. Occlusion by leaves is the normal case. Small fruit is `gas-cv-small-objects`.
4. Disease pixels need a labeled mask, not a healthy-versus-sick image tag, if the product is a spray map.
5. Split by field or by row, not by random frames from one pass (`gas-cv-video-data`).

## Checklist

- [ ] Unit of detection is named
- [ ] A second lighting condition is in val
- [ ] Split is by field or row
- [ ] No yield number without a count you measured
