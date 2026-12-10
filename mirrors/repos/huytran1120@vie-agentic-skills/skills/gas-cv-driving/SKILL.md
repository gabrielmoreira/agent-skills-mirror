---
name: gas-cv-driving
description: Use for /gas-cv-driving. Use when scoping camera or lidar perception for a vehicle. This skill does not produce a driving command.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Driving perception

Perception only. Lane lines are `gas-cv-lane-detection`. KITTI and nuScenes scores are their cards. A bird's-eye grid is `gas-cv-bev`. Lidar boxes are `gas-cv-lidar`. None of these steer, brake, or say the vehicle is safe to operate.

## Limits

Write the operational domain the safety owner gave you (road type, speed, weather). If nobody wrote it, the domain is unknown and you do not claim coverage. A val set from one city is not that domain (`gas-cv-domain-shift`).

Do not output a control. Do not tune a planner. A perception metric is not a safety case. Say that in the report (`gas-cv-responsible`).

People on the road are not a face gallery (`gas-cv-consent`).

## Checklist

- [ ] No control output
- [ ] Domain written by the owner, or marked unknown
- [ ] Metric is a perception card, not a safety claim
- [ ] No identity database
