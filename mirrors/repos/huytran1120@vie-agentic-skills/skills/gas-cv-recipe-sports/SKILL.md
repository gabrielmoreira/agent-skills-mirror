---
name: gas-cv-recipe-sports
description: Use for /gas-cv-recipe-sports. Use when tracking players or the ball in sports video for analytics the rights holder allows.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Sports analytics

Broadcast or fixed-arena video. The usual questions are where the ball went and who was open. Identity of a person beyond a jersey number the competition already publishes is out of scope.

## Order

1. Detect players and the ball (`gas-cv-detection`, `gas-cv-small-objects` for the ball).
2. Track with `gas-cv-tracking`. A cut in a broadcast resets ids. Do not carry an id across a cut.
3. The pitch is a plane. A homography from the pitch markings (`gas-cv-opencv`) puts image points in field metres. Calibrate it per camera (`gas-cv-pnp-pose` if you have the pitch dimensions).
4. Team or jersey color is a classifier on the crop, not a face embedding.
5. Report events you can check against a labeled val game: possession changes, shots. Do not report a metric you did not score.

## Split

By match. Frames from the same match in train and val leak formations.

## Checklist

- [ ] Rights to the video are the user's problem to confirm. Do not scrape broadcasts.
- [ ] Ids reset on cuts
- [ ] Field homography is per camera
- [ ] Val is another match
