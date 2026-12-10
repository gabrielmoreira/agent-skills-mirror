---
name: gas-cv-curriculum
description: Use for /gas-cv-curriculum. Use when ordering training examples from easier to harder instead of shuffling.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Curriculum learning

A curriculum is an order. It is a hypothesis, not a default.

## Define easy

Write the score before you train: larger boxes, sharper images, or classes the current model already gets right. "Easy" with no definition is a shuffle with a story.

Train one run shuffled and one run ordered (`gas-cv-ablations`). Keep the order only if val moves. Val is never sorted. The metric set stays the real frequency (`gas-cv-class-imbalance`).

Do not change the learning rate in the same run (`gas-cv-lr-schedule`).

## Checklist

- [ ] Difficulty score is defined
- [ ] A shuffled run is the baseline
- [ ] Val order is unchanged
- [ ] One change only
