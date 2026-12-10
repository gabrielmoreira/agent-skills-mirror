---
name: gas-cv-overfit
description: Use for /gas-cv-overfit. Use when deciding whether a vision model is memorizing, underfitting, or leaking across splits.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Overfitting diagnosis

A train metric far above val is the symptom. The cause is not always "needs more dropout".

## Order

1. **Can the loop learn?** Train on a handful of images until the train loss collapses. If it does not, the bug is the pipeline (`gas-cv-loss-debug`), and regularization will not help.
2. **Is val leaked?** Near-duplicate frames in both splits inflate val and hide overfitting (`gas-cv-video-data`). Fix the split before you judge the gap.
3. **Gap on a clean split.** Train high, val low: fewer epochs (`gas-cv-training`), a smaller model, or one regularizer (`gas-cv-regularization`). Not all three in one run.
4. **Both low.** Underfitting or a label problem (`gas-cv-label-noise`), not overfitting.

Report train and val on the same metric. Train loss versus val mAP is not a gap you can subtract.

## Checklist

- [ ] Tiny subset can be memorized
- [ ] Leak check is clean
- [ ] Train and val use the same metric
- [ ] One response, then a new measurement (`gas-cv-improve-loop`)
