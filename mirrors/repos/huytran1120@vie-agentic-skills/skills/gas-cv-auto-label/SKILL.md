---
name: gas-cv-auto-label
description: Use for /gas-cv-auto-label. Use when a teacher model proposes boxes, masks, or classes that a person still has to accept.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Auto-labeling

A teacher proposes labels. A person accepts them. Unreviewed proposals are not ground truth (`gas-cv-fm-data-curation`).

## Procedure

1. Record the teacher checkpoint id.
2. Run it on unlabeled images. Keep proposals above a score you picked on a reviewed sample, not a default of 0.25 copied from a detector demo (`gas-cv-calibration`).
3. A person checks a sample of accepted proposals and the rejects (`gas-cv-labeler-qa`). If the sample is wrong, raise the threshold or change the teacher. Do not relabel the metric to match the teacher.
4. Val and any gate set stay human labels or a public split. Never auto-label them.
5. Store teacher id, threshold, and date in the row (`gas-cv-data-contract`).

Active selection of what to label next is `gas-cv-fm-continuous-training`, not this skill.

## Checklist

- [ ] Teacher id and threshold stored
- [ ] A reviewed sample of the accepted set
- [ ] Val was not auto-labeled
- [ ] Proposals are not described as human labels
