---
name: gas-cv-improve-loop
description: Use for /gas-cv-improve-loop. Use when iterating on an existing vision model: measure, hypothesize, run one experiment, evaluate, ship, and monitor. Hands encoder work to the foundation flywheel.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Improvement loop

One cycle changes one thing. The assessment plan (`gas-cv-assess-existing`) picks the thing. This skill runs it.

## Cycle

1. **Measure.** Frozen val, the metric from `gas-cv-metrics`, plus the slice you hope to move (one class, one camera, one size bin). Record the command, the data version, and the weight id (`gas-cv-reproducibility`).
2. **Hypothesize.** One sentence: "Val misses small helmets because tiles are larger than the object, not because the backbone is weak." If you have two sentences, you have two cycles.
3. **Experiment.** One code or data change. Use their trainer (`gas-cv-framework-map`). Do not also switch optimizers.
4. **Evaluate.** Same val command as step 1. Report the delta on the headline metric and on the slice. A slice win with a headline crash is not a ship.
5. **Ship.** Only if the gate in their promote file (or the one you wrote this cycle) passes. Shadow before replacing the live weight (`gas-cv-fm-continuous-training` if they have a registry, otherwise a second endpoint).
6. **Monitor.** For a week of their traffic or the next labeled batch: the slice rate, latency, and any new failure mode (`gas-cv-failure-mining`). Then start cycle N+1 from the new baseline.

## When to leave this loop

| Evidence | Go to |
|---|---|
| Shared ids in train and val | `gas-cv-video-data`, then remeasure. The old delta is void. |
| Labels disagree with the pixels | `gas-cv-label-noise` |
| More data of the same kind does nothing, and a bigger head does nothing, on a clean split | `gas-cv-foundation-flywheel` |
| The model is right and the camera path is slow | `gas-cv-latency-accuracy`, `gas-cv-performance` |
| Confidence is wrong but rank is fine | `gas-cv-calibration` |

The foundation flywheel is the encoder loop. This file is the task-model loop. Do not run both in one cycle.

## Record

Append to `docs/vision-iterations.md`:

```text
cycle: 3
hypothesis: small helmets need 960 imgsz
change: imgsz 640 -> 960, nothing else
val mAP50-95: 0.41 -> 0.43
small-object AP: 0.12 -> 0.19
decision: shadow
```

Numbers come from the log. If you did not run it, the cell stays empty.

## Stop

- The hypothesis is "try a bigger model" with no slice.
- Train and val both rose because the split leaked.
- Two knobs moved.
- The deploy preprocess was not the train preprocess.

## Checklist

- [ ] One hypothesis and one change
- [ ] Val was frozen before the run
- [ ] The log cell is filled from a command you ran
- [ ] Stop rules were checked before a second experiment

