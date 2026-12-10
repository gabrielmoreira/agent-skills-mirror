---
name: gas-cv-wildlife
description: Use for /gas-cv-wildlife. Use when classifying species or counting animals in camera-trap images.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Wildlife

Empty frames are a class or a filter. A detector that fires on grass will dominate the count (`gas-cv-counting`).

## Split

By location and by time. Nearby frames of the same animal in train and val leak (`gas-cv-video-data`). Species labels are the ontology (`gas-cv-label-ontology`). Rare species are `gas-cv-long-tail`, and val stays the real frequency.

People who walk through a trap are redacted (`gas-cv-privacy-redaction`). The product is the animal, not a person.

## Score

Per-species accuracy or detection AP, plus the empty-frame false positive rate. A headline accuracy that ignores empty frames is inflated.

## Checklist

- [ ] Empty frames handled
- [ ] Split by location
- [ ] People redacted
- [ ] Per-species number reported
