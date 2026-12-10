---
name: gas-cv-data-contract
description: Use for /gas-cv-data-contract. Use when a vision dataset needs a versioned schema for each record before training or export.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Data contract

`gas-cv-dataset-formats` is COCO, YOLO, and VOC geometry. This skill is the record you refuse to train on when fields are missing.

## Required

Write a schema in git. A row needs at least:

- image id and path
- `source_id` (video, session, or camera-day) for the leak check (`gas-cv-video-data`)
- split
- label geometry and class ids from `gas-cv-label-ontology`
- width and height in pixels

Optional, when they exist: teacher id and threshold (`gas-cv-auto-label`), data version (`gas-cv-data-versioning`), redaction flag (`gas-cv-privacy-redaction`).

Validate before train. `jsonschema` is fine if the rows are JSON. A failed row is dropped or fixed, not silently coerced. Class ids outside the ontology fail the run.

## Change

Bump the schema version when you add a field or change a meaning. Old rows do not match the new version until you migrate them. Do not train a mix of two schemas and call it one dataset.

## Checklist

- [ ] Schema file is in git
- [ ] `source_id` and split are required
- [ ] Invalid rows fail the load
- [ ] Schema version is on the training record
