---
name: gas-cv-tracking-metrics
description: Use for /gas-cv-tracking-metrics. Use when scoring a multi-object tracker with HOTA, MOTA, or IDF1, including TrackEval.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Tracking metrics

`gas-cv-metrics` is for detection and classification. Trackers need association scores.

| Metric | What it punishes |
|---|---|
| MOTA | Misses, false positives, and id switches, in one legacy mix |
| IDF1 | Id correctness more than box tightness |
| HOTA | Detection and association, separated, then combined |

HOTA is the one to quote when you can. MOTA can rise while ids are worse. Report HOTA, AssA, DetA, and IDF1 if the tool prints them. Do not report only MOTA.

## TrackEval

File layout is `gas-cv-eval-mot`. The tool is https://github.com/JonathonLuiten/TrackEval . Run the script that matches the benchmark and read the summary CSV it writes. Do not hand-compute HOTA.

A higher HOTA from a stronger detector is not a better tracker. Compare trackers on the same boxes (public detection) when the question is association.

## Checklist

- [ ] Same detections when comparing trackers
- [ ] HOTA plus IDF1, not MOTA alone
- [ ] Numbers come from TrackEval output, not a recollection
- [ ] Sequence ids are stable (`gas-cv-eval-mot`)
