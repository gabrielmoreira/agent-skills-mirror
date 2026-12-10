---
name: gas-cv-vlm-grounding
description: Use for /gas-cv-vlm-grounding. Use when a vision-language answer may be fluent without being tied to the image.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Grounding and hallucination

HallusionBench (Guan, Liu, et al., 2024, https://arxiv.org/abs/2310.14566) asks control questions so a language prior can be separated from a visual mistake. Use that idea even if you do not run their full set: for a sample of errors, show the question with the image, the question with a changed image, and the question with no image.

## What to record

- Language prior: the model answers the same with no image, or with a flipped image.
- Visual failure: the no-image answer is different, and the image answer is still wrong.
- A pointer: Molmo (Deitke et al., 2024, https://arxiv.org/abs/2409.17146) collects points so the answer names a pixel. If your task is "where", require a point or a box and score it (`gas-cv-referring-seg`). A paragraph that does not land on a pixel is not grounded.

Do not "fix" a language prior by hiding the no-image baseline. Report it (`gas-cv-frontier-eval`).

## Checklist

- [ ] A no-image control exists for the audited slice
- [ ] Language prior and visual failure are counted separately
- [ ] Location answers have a point or a box
- [ ] The slice size is written (`gas-cv-significance`)

## References

- https://arxiv.org/abs/2310.14566
- https://arxiv.org/abs/2409.17146
