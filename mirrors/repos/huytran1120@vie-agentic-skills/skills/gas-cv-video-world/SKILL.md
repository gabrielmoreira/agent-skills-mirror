---
name: gas-cv-video-world
description: Use for /gas-cv-video-world. Use when pretraining a video model that later supports prediction or planning, not only clip classification.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Video world model

Clip classification is `gas-cv-action-recognition`. VideoMAE is `gas-cv-videomae`. This skill is a two-stage video model.

## Stages

V-JEPA 2 (Assran, Bardes, et al., 2025, https://arxiv.org/abs/2506.09985) first trains an action-free predictor on internet video: masked segments are predicted in representation space, which is the video form of `gas-cv-jepa`. A second, smaller model is then trained on robot video to condition on actions. They report planning with that second model, not with the action-free encoder alone.

Do not skip stage one and call a classifier a world model. Do not claim a robot result unless you ran the action-conditioned model on held-out scenes. A lab deployment is not this skill (`gas-cv-grasp` still does not command hardware).

Val clips follow `gas-cv-video-data`.

## Checklist

- [ ] Stage one is action-free and is scored on a video understanding set
- [ ] Stage two, if any, is a separate run on interaction data you may use
- [ ] Planning claims name the action-conditioned checkpoint
- [ ] No motor command is emitted from this pack

## References

- https://arxiv.org/abs/2506.09985
- https://arxiv.org/abs/2301.08243
