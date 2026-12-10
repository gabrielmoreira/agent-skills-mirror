---
name: gas-cv-eval-dashboard
description: Use for /gas-cv-eval-dashboard. Use when presenting per-class and per-slice vision metrics from a frozen eval JSON.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Eval dashboard

A chart is not a new metric. The numbers come from the eval card you already ran (`gas-cv-eval-coco` and the others) or from `gas-cv-metrics`.

## Show

- The split name and the checkpoint id on the page.
- Per-class scores, not only the mean (`gas-cv-class-imbalance`).
- The slices you care about (size, camera, night) from `gas-cv-error-analysis`.
- The previous promoted checkpoint on the same split, if you have one (`gas-cv-fm-continuous-training`).

FiftyOne can show the images behind a slice (`gas-cv-dataset-qa`). A dashboard that cannot open the worst images is only a table. That is still fine if the table has the split and the id.

Do not retune a threshold from the dashboard and overwrite the JSON. Thresholds are `gas-cv-calibration`. A movement smaller than the noise is `gas-cv-significance`.

## Checklist

- [ ] Split and checkpoint id visible
- [ ] Per-class or per-slice, not only the mean
- [ ] Numbers match the eval JSON
- [ ] Worst images can be opened, or you say it is a table only
