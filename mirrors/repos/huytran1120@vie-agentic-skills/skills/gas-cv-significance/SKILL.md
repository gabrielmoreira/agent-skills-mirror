---
name: gas-cv-significance
description: Use for /gas-cv-significance. Use when deciding whether a vision metric change is larger than noise on the val set.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Statistical significance

A higher mAP on one run is not a win until you know the noise.

## Compare

Paired bootstrap over images: resample the val images with replacement, recompute the metric, repeat. The interval is the spread of those recomputes. If the interval on the difference crosses zero, the change is inconclusive. Do not ship it as an improvement.

Video frames are not independent. Resample `source_id` groups, not frames (`gas-cv-video-data`), or the interval is too narrow.

One seed is weaker than the bootstrap. Several seeds (`gas-cv-ablations`) plus the interval is the report. Do not run a t-test on per-image AP as if it were a normal mean unless you have checked that assumption. The bootstrap is the default.

Small val sets move a lot (`gas-cv-class-imbalance`). Say the image count next to the interval.

## Checklist

- [ ] Paired on the same images
- [ ] Clusters are source ids for video
- [ ] Interval reported, not only the point estimate
- [ ] Inconclusive stays inconclusive
