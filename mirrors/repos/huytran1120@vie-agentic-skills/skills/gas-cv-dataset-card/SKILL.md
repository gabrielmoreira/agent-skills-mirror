---
name: gas-cv-dataset-card
description: Use for /gas-cv-dataset-card. Use when writing a dataset card for a vision set. A model card is a different document.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Dataset card

A model card is `gas-cv-fm-evaluation`. This card describes the data.

## Sections

- What the images are, and what they are not.
- Who collected them, and the license (`gas-cv-fm-data-sourcing`).
- Class list and ontology version (`gas-cv-label-ontology`).
- Counts per split and per class.
- `source_id` rule and how you prevented leakage (`gas-cv-video-data`).
- Preprocessing: resize, redaction (`gas-cv-privacy-redaction`), auto-labels (`gas-cv-auto-label`) with the teacher id.
- Data version (`gas-cv-data-versioning`).
- Intended use and uses you refuse (not a face gallery, not a medical device, unless that is actually true).

Every number comes from a file you can point at (a count script, the contract). Do not invent a class balance.

## Checklist

- [ ] License stated
- [ ] Split counts match the manifest
- [ ] Auto-label and redaction called out
- [ ] This is not stored as the model card
