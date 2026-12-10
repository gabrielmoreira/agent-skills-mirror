---
name: gas-cv-sim-to-real
description: Use for /gas-cv-sim-to-real. Use when a vision model trained in simulation must be judged on real images.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Sim to real

Generating the synthetic set is `gas-cv-sim-data`. This skill is the gap.

## Measure

Val is real. Sim mAP is a training diagnostic. The number you quote is real val (`gas-cv-metrics`).

Change one transfer idea at a time (`gas-cv-ablations`): randomization in the simulator, a few real labels, or a different texture. Domain shift across real cameras is `gas-cv-domain-shift` and is not the same experiment.

If real val does not move, the sim set is not helping. Stop adding sim images.

## Checklist

- [ ] Quoted metric is real val
- [ ] One transfer change
- [ ] Sim images absent from val
- [ ] A flat real metric ends the sim experiment
