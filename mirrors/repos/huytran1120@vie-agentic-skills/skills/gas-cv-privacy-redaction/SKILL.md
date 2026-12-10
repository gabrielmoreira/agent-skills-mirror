---
name: gas-cv-privacy-redaction
description: Use for /gas-cv-privacy-redaction. Use when blurring or removing faces, plates, or contact text before a vision dataset is stored or shared.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Privacy redaction

Make a copy that does not show an identity. This is not face recognition (`gas-cv-faces`) and not plate reading (`gas-cv-recipe-traffic`).

## What to cover

- Faces: a face detector, then a strong blur or pixelation on the box. Do not save the crop. Do not store a recognition embedding.
- Plates: blur them unless the dataset's purpose is plate text, in which case `gas-cv-recipe-traffic` governs retention instead.
- Contact text: emails, phone numbers, and government id numbers found by OCR (`gas-cv-ocr`). Blur the line. Do not log the string.
- Medical identifiers in DICOM stay in `gas-cv-medical`.

Run this before the file leaves the environment. Count how many regions you redacted. A dataset card (`gas-cv-dataset-card`) says that redaction happened.

If the purpose is to identify a person, stop. Redaction is the wrong skill, and identification still needs the faces limits. Whether you may keep a recognizable person at all is `gas-cv-consent`.

## Checklist

- [ ] Output is a new file, not an overwrite of the only original unless that was the request
- [ ] No face crops and no plate strings in the log
- [ ] Counts of redacted regions
- [ ] Card or contract notes the redaction
