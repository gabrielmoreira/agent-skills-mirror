---
name: gas-cv-sports-broadcast
description: Use for /gas-cv-sports-broadcast. Use when adding graphics to sports video the rights holder allows. Player analytics stay in the sports recipe.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Sports broadcast

Tracking and the pitch homography are `gas-cv-recipe-sports`. This skill is the graphic on the broadcast.

## Rights

Use footage the rights holder allowed. Do not scrape a feed. Do not identify a person beyond the jersey number the competition already shows (`gas-cv-faces` does not get a new exception here).

## Graphics

A graphic must not cover the play. Define a safe region. Keypoints or boxes drive the graphic (`gas-cv-pose-effect`) and hide it when confidence is low. A replay is a cut. Reset ids on the cut (`gas-cv-recipe-sports`).

The score is whether the graphic tracked the right player through a clip a person checked, not a training mAP.

## Checklist

- [ ] Rights stated
- [ ] Safe region defined
- [ ] Low confidence hides the graphic
- [ ] Ids reset on cuts
