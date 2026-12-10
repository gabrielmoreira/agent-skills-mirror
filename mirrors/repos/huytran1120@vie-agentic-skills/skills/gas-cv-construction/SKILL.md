---
name: gas-cv-construction
description: Use for /gas-cv-construction. Use when checking PPE or a work zone on a site the operator controls, without identifying workers.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Construction site vision

A generic site camera is `gas-cv-recipe-site-camera`. This skill is helmet, vest, or a zone a person must not enter. It does not name the person.

## Detect

Person and PPE classes from `gas-cv-detection`. The zone is a polygon in config. A missing helmet is a class or a rule you can check on labeled frames. The metric is missed violations and false alarms on a held-out day (`gas-cv-calibration`). False alarms that stop work are part of the score.

Do not enroll faces. Do not track a worker off the site (`gas-cv-reid`). Stored video follows the retention in the site-camera skill. Blur faces in anything you keep (`gas-cv-privacy-redaction`) unless a separate consent already exists (`gas-cv-consent`).

## Checklist

- [ ] PPE classes defined
- [ ] Zone is data
- [ ] False alarms reported
- [ ] No identity gallery
