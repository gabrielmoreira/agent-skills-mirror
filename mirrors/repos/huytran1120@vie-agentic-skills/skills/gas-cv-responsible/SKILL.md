---
name: gas-cv-responsible
description: Use for /gas-cv-responsible. Use when deciding whether a vision system is allowed to ship, as a checklist over the other governance skills.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Responsible use

Open this before a promotion (`gas-cv-fm-continuous-training`). It does not replace the metric.

## Checklist

- [ ] License of data and weights is a yes (`gas-cv-license`)
- [ ] People: consent is written, or faces are redacted (`gas-cv-consent`)
- [ ] Slices you have labels for are reported (`gas-cv-fairness`)
- [ ] The robustness drop is in the report (`gas-cv-adversarial`, `gas-cv-robustness`)
- [ ] Medical output is not a diagnosis (`gas-cv-clinical-workflow`)
- [ ] Driving output is not a control (`gas-cv-driving`)
- [ ] The eval is on the right card, and the change beats noise (`gas-cv-significance`)
- [ ] A rollback id still loads (`gas-cv-fm-continuous-training`)

Any no stops the ship. Do not average a no into a yes.

## Done when

The checklist is in the release notes (`gas-cv-fm-release`) with a name and a date.
