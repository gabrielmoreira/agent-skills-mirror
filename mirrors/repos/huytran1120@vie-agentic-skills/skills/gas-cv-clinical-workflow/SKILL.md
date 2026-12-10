---
name: gas-cv-clinical-workflow
description: Use for /gas-cv-clinical-workflow. Use when moving de-identified medical images through a review queue. This is not a diagnosis and not a medical device.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Imaging workflow

Loading a DICOM or NIfTI is `gas-cv-medical`. This skill is the path around that file.

## Path

1. De-identify before the file reaches a training or labeling machine (`gas-cv-medical`, `gas-cv-privacy-redaction`).
2. A model may rank or highlight a region. A person reviews it. The model does not produce a diagnosis, a treatment, or a regulatory claim.
3. Split by patient, which the medical skill already requires.
4. The review decision is the label, not the model's score (`gas-cv-auto-label`).

Do not set a clinical threshold. Do not report accuracy as a clinical outcome.

## Checklist

- [ ] De-identified before the queue
- [ ] A person reviews model output
- [ ] Patient-level split
- [ ] No diagnosis and no device claim
