---
name: gas-cv-fm-release
description: Use for /gas-cv-fm-release. Use when publishing an in-house vision checkpoint, including the files a stranger needs to load it.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Model release

The model card text is `gas-cv-fm-evaluation`. The registry stage is `gas-cv-fm-continuous-training`. This skill is the artifact you hand someone.

## The bundle

- Weight file and the parent id
- Family yaml (patch, resolution, dim) from `gas-cv-fm-architecture`
- Preprocess that matches eval, in code, not a paragraph
- Eval JSON and the card
- License of the weights and of the data (`gas-cv-license`). Unknown license means you do not publish.
- A checksum of the weight file
- The commit that produced it

Load the bundle on a clean environment and run one val batch. A release that only loads on the training machine is not a release.

Do not include a face-recognition gallery, patient images, or a private scrape (`gas-cv-consent`, `gas-cv-medical`).

## Checklist

- [ ] Card matches the JSON
- [ ] License is known
- [ ] Checksum stored
- [ ] Clean-environment load succeeded
