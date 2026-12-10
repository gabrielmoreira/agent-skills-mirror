---
name: gas-cv-consent
description: Use for /gas-cv-consent. Use when deciding whether images of people may be collected, stored, or used to identify them.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Consent and people

Blurring is `gas-cv-privacy-redaction`. Face matching is `gas-cv-faces`. This skill is the decision before either one.

## Required

A purpose, who is told, how long images are kept, and how a person can be removed. Missing any one of those is a no for identity, and a no for keeping recognizable faces. Default is to redact.

Do not collect covertly. Do not buy a face gallery. Do not join cameras, plates, and a name (`gas-cv-recipe-traffic`, `gas-cv-reid`). A workplace or a public site still needs the purpose written down (`gas-cv-recipe-site-camera`, `gas-cv-construction`).

Medical images follow `gas-cv-clinical-workflow` as well.

## Checklist

- [ ] Purpose, notice, retention, and deletion are written, or the answer is no
- [ ] Recognizable faces redacted by default
- [ ] No covert collection
- [ ] No cross-system identity join
