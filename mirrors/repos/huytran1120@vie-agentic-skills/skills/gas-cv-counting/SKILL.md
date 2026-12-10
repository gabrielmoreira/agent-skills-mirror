---
name: gas-cv-counting
description: Use for /gas-cv-counting. Use when the product metric is a count of objects, not detection mAP, including double-counting from tiles or tracks.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Counting

Mean absolute error and root mean squared error of the count, on images or on video segments. mAP does not answer "how many".

## Detect then count

Count matched objects, not raw boxes.

- One ground-truth object must contribute at most one to the count. NMS and the match IoU from `gas-cv-error-analysis` come first.
- Tiles (`gas-cv-small-objects`) double-count the overlap unless the merge step ran.
- Tracks (`gas-cv-tracking`) count ids, not boxes per frame, when the question is "unique objects in the clip". A broken id that splits one person into three is a count error. Reset ids on a cut.

## Density (crowds)

Use a density map when people overlap so hard that boxes are not the object. This is the crowd skill. Do not add a second one.

- The label is points, or a density built from those points. The count is the sum of the map, not the number of local peaks, unless you measured peaks against the point count.
- A blank image sums near zero. If it does not, the model is biased high and the MAE will lie.
- Score MAE and RMSE of the count (`gas-cv-metrics` does not apply as mAP here).
- Split by scene. The same plaza in train and val memorizes the crowd.

## Leakage

Counting datasets from video leak the same way as detectors (`gas-cv-video-data`). A static camera with the same crowd in train and val memorizes the count.

## Done when

The iteration record has MAE on the held-out scenes and a note of how a box became a count (match rule, tile merge, or track id).
