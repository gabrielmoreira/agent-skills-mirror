---
name: gas-cv-license
description: Use for /gas-cv-license. Use when deciding whether a vision dataset or a checkpoint may be trained on or shipped.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# License compliance

Collecting images is `gas-cv-fm-data-sourcing`. This skill is the yes or no before train and before release (`gas-cv-fm-release`).

## Check

For the data and for the weights, write: the license name, whether commercial use is allowed, whether redistribution is allowed, and the attribution duty. Unknown is a no. A model card that says "research only" is a no for a product.

Do not mix a non-commercial set into a commercial train and call the weights commercial. The strictest term you cannot separate still applies.

Record the decision next to the data version (`gas-cv-data-versioning`). A later download does not inherit an old yes.

## Checklist

- [ ] License name for data and for weights
- [ ] Unknown is a no
- [ ] Commercial and redistribution answered
- [ ] Decision stored with the data version
