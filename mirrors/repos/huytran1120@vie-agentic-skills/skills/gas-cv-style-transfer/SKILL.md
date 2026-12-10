---
name: gas-cv-style-transfer
description: Use for /gas-cv-style-transfer. Use when restyling an image or video frame. The result is not a photograph of a real event.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Style transfer

A training-data generator is `gas-cv-generative-aug`. This skill is a look applied to a frame you may alter.

## Run

Use a stylization model whose card you can load, or OpenCV's stylization if the build you installed includes it. Pin the checkpoint. Match the frame size the model expects.

Keep the unstyled frame. The styled output is labeled as styled. Do not present it as a camera original, and do not put it in a val set (`gas-cv-generative-aug`).

A person in the frame is still that person. Style transfer is not consent to publish them (`gas-cv-consent`).

## Checklist

- [ ] Checkpoint or OpenCV function named
- [ ] Unstyled original kept
- [ ] Output labeled as styled
- [ ] Not used as val data
