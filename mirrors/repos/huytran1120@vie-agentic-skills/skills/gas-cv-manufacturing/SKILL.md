---
name: gas-cv-manufacturing
description: Use for /gas-cv-manufacturing. Use when checking that the right parts are present in an assembly, as opposed to inspecting a surface for defects.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Assembly check

Surface defects are `gas-cv-recipe-inspection`. This skill is presence and position: the fastener is there, the connector is seated, the part is the right variant (`gas-cv-fine-grained`).

## Setup

A fixed camera and a fixture. The template is a list of expected parts and regions. Detect or classify inside each region (`gas-cv-detection`). The metric is a missed part and a false call, not mAP alone. A false call stops the line. Measure both (`gas-cv-calibration`).

Light is part of the fixture. A new shift's lighting is `gas-cv-domain-shift`.

## Checklist

- [ ] Expected parts are a list
- [ ] Misses and false calls both reported
- [ ] Camera is fixed
- [ ] Not a surface-defect model unless you also ran that recipe
