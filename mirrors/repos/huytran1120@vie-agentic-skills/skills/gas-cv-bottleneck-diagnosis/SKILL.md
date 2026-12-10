---
name: gas-cv-bottleneck-diagnosis
description: Use for /gas-cv-bottleneck-diagnosis. Use when deciding whether an existing vision model is limited by data, labels, or capacity before paying for a long training run.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Data versus model

Two cheap runs. Then you know which skill to open. Do not skip to a new backbone.

## Run A, data

Hold the architecture fixed. Add a small, correctly labeled batch aimed at the worst slice from `gas-cv-error-analysis` (on the order of the slice, not "the whole web"). Retrain or fine-tune with their recipe (`gas-cv-training`).

- The slice moves: the limit was examples. Next cycle is more of that data (`gas-cv-labeling`), not pretraining.
- The slice does not move: go to run B. Also look at `gas-cv-label-noise`. Dirty labels look like "data did nothing".

## Run B, capacity

Hold the data fixed. Increase capacity in their framework only: a larger Ultralytics scale, a deeper config they already have, or a longer fine-tune of the head with the backbone frozen and then unfrozen. One of those, not all three.

- The slice moves: capacity or optimization. Stay in `gas-cv-improve-loop`.
- The slice does not move, and run A did not move, and a 30-image audit shows the labels match the pixels: the features may be the limit. Then `gas-cv-foundation-flywheel`, with the sentence set to that slice.

## Do not conclude

- From a train loss gap alone. Val slice or it did not happen.
- From one image.
- That "we need a foundation model" while train and val share video ids (`gas-cv-video-data`).

## Record

```text
slice: small helmets, AP 0.12
run A: +200 labeled helmets, AP 0.12
run B: yolo26s -> yolo26m, AP 0.13
next: gas-cv-label-noise on helmet, then reassess
```

## Checklist

- [ ] Run A changes data only
- [ ] Run B changes capacity only
- [ ] Both scores are on the same val slice
- [ ] The next skill is named from the two numbers

