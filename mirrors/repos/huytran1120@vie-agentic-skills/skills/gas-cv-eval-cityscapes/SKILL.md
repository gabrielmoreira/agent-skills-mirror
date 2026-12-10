---
name: gas-cv-eval-cityscapes
description: Use for /gas-cv-eval-cityscapes. Use when reporting Cityscapes semantic segmentation on the 19 evaluation classes.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Cityscapes eval

Cityscapes has label ids and train ids. The official score is 19 classes using train ids. Scoring raw label ids as if they were 0..18 is a common silent failure.

Use `cityscapesscripts` if you want the official number. A hand-rolled mIoU must ignore void (255 after the usual mapping) and average the 19 classes, not the void class.

Predict at the crop the training used, then upsample with nearest neighbor to the label resolution.

Val cities must not appear in train. A random frame split inside one city leaks.

## Checklist

- [ ] Train ids, 19 classes
- [ ] Void ignored
- [ ] Official script or an equivalent you described
- [ ] Split is by city, not by frame
