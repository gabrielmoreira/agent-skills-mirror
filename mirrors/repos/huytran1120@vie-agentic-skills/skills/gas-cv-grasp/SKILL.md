---
name: gas-cv-grasp
description: Use for /gas-cv-grasp. Use when proposing a gripper pose on an object from vision. This does not move a robot.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Grasp perception

The output is a pose for a gripper and a quality score. It is not a joint trajectory and not a command to hardware.

## Run

Use the grasp repo you pin and its checkpoint. Do not invent `predict_grasp`. The camera intrinsics and the depth frame must be the pair the model expects (`gas-cv-depth-sensors` or `gas-cv-depth-pointcloud`). A grasp that intersects the table in the point cloud is a rejection, not a success.

## Score

On a labeled set, the fraction of grasps a person or a simulator marked as successful, at a stated approach. A pretty picture is not the score. Sim images follow `gas-cv-sim-to-real` before you claim a real gripper would work.

## Checklist

- [ ] No motor command
- [ ] Intrinsics and depth match the model
- [ ] Table collisions rejected
- [ ] Success rate on a labeled set
