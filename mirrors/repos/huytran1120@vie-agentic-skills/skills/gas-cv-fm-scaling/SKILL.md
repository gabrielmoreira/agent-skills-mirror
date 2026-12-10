---
name: gas-cv-fm-scaling
description: Use for /gas-cv-fm-scaling. Use when running a small scaling comparison of model size, data, or compute for an in-house vision encoder.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Scaling experiments

A scaling run is a set of small proxies, not a guess at a law. `gas-cv-fm-architecture` already caps GPU-hours. This skill spends some of that cap on a comparison.

## Protocol

Change one axis (`gas-cv-ablations`): width, depth, or images seen. Hold the others, including patch size (`gas-cv-fm-patch`) and the data version. Score the same frozen probe (`gas-cv-fm-evaluation`).

Three points are the minimum that can show a slope. Two points are an anecdote. Do not fit a published exponent and call it your result. Report the measured probe and the measured GPU-hours.

Stop when the next point would pass the cap. A curve you did not finish is labeled unfinished.

## Checklist

- [ ] One axis changes
- [ ] Same data version and probe
- [ ] At least three finished points, or the run is marked unfinished
- [ ] GPU-hours come from the scheduler, not a blog
