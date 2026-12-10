---
name: gas-cv-fairness
description: Use for /gas-cv-fairness. Use when comparing a vision model's errors across slices the team already defined, without inferring a person's traits from pixels.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Fairness audit

Do not train a classifier to guess race, gender, or other traits from a face. If the team has a slice label they collected with consent (site, camera, time of day, a self-reported group), report the metric on each slice (`gas-cv-error-analysis`).

## Report

The same metric as the product (`gas-cv-metrics`), per slice, with the count in the slice. A slice with a handful of images is noise (`gas-cv-significance`). A gap is a finding, not an automatic fix. The next experiment is one change (`gas-cv-ablations`), often more data from that slice (`gas-cv-long-tail`).

A single average that hides the worst slice is not a pass (`gas-cv-responsible`).

## Checklist

- [ ] No trait inferred from pixels
- [ ] Slice labels were collected on purpose
- [ ] Count and metric per slice
- [ ] Small slices marked as noise
