---
name: gas-cv-fine-grained
description: Use for /gas-cv-fine-grained. Use when classes differ by a small part, such as species, SKU variants, or defect subtypes.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Fine-grained classification

`gas-cv-classification` is a coarse label. Here the classes are siblings. A model can ace the parent ("bird", "shoe") and fail the leaf.

## Train

Keep the leaf name as the class. Do not train on the parent and call it fine-grained. Use a higher resolution when the difference is a part (a logo, a beak, a scratch). The preprocess must match deploy (`gas-cv-training`).

Confusion among two siblings is the error to plot (`gas-cv-error-analysis`). Overall top-1 hides that pair.

## Split

Near-duplicate photos of the same individual or the same physical item go in one split (`gas-cv-video-data`). Otherwise val top-1 is memorization of that item.

## Checklist

- [ ] Labels are the leaf classes
- [ ] Resolution is enough to see the part
- [ ] Sibling confusion is reported
- [ ] The same physical item is not in train and val
