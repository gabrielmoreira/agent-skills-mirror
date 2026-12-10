---
name: gas-cv-eval-openimages
description: Use for /gas-cv-eval-openimages. Use when scoring detection on Open Images, including hierarchy and group-of boxes.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Open Images eval

COCO mAP is `gas-cv-eval-coco`. Open Images is not that number. The challenge cares about the class hierarchy and about group-of boxes.

## Protocol

Use the official Open Images evaluator for the annotation version you downloaded. If you flatten the hierarchy and drop group-of boxes, say "flat COCO-style on Open Images", and do not compare it to a challenge leaderboard.

Class ids are Open Images mids, not COCO ids. A missed map zeros a class (`gas-cv-label-ontology`).

Score validation. Do not tune on the test set. Parent and leaf both in the metric only if the evaluator says so.

## Checklist

- [ ] Hierarchy handled, or the simplification is named
- [ ] Group-of policy stated
- [ ] Ids are Open Images ids
- [ ] Validation split, not test
