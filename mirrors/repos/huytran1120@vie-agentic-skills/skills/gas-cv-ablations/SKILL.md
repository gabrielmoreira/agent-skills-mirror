---
name: gas-cv-ablations
description: Use for /gas-cv-ablations. Use when running ablations on an existing vision training setup so each comparison changes one factor and reports a delta.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Ablations

An ablation answers "did this factor matter". It is not a search over every flag in one night.

## Rules

- One factor: augmentation on or off, imgsz, freeze epochs, loss weight, tile on or off.
- Same data version, same val split, same number of epochs unless epochs are the factor.
- Same seed list. Two seeds are enough to see a coin flip. Ten seeds are a paper. One seed is a hint. Say which you ran.
- The baseline is a finished run you can reload, not a memory of last month's mAP.

## Report

```text
factor: mosaic
baseline mAP50-95: 0.41 (seed 0), 0.40 (seed 1)
mosaic off: 0.37, 0.38
delta: about -0.03
decision: keep mosaic
```

If the two seeds of the baseline differ by more than the delta, you did not measure the factor. Get a third seed or a larger val set before you delete the feature.

## Do not

- Change the learning rate and the augmentation together.
- Compare a run that trained longer and call it the augmentation.
- Average in a crashed run.

Ultralytics already logs hyperparameters in the run directory. Point at that directory. For a custom loop, log the factor in `gas-cv-reproducibility`.

## Done when

The iteration record cites the baseline run id and the ablated run id.
