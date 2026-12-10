---
name: gas-cv-eval-lvis
description: Use for /gas-cv-eval-lvis. Use when scoring detection on LVIS, including rare, common, and frequent AP.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# LVIS eval

LVIS is a long-tail detection set. Mean AP hides the rare classes. Report APr, APc, and APf with the overall AP.

Use the LVIS API that matches the annotation version you downloaded (`lvis` package, `LVISEval`). The max detections per image in the official protocol is part of the number. Do not compare a run at 100 detections to a run at 300.

`category_id` must be the LVIS id. A COCO-trained head evaluated as if it shared LVIS ids is an invalid score. Say the label map.

Rare classes with almost no val instances move a lot between seeds. Say the instance count before you claim a gain (`gas-cv-class-imbalance`).

## Checklist

- [ ] APr, APc, APf and AP
- [ ] Max detections stated
- [ ] Ids are LVIS ids
- [ ] Rare-class instance counts next to APr
