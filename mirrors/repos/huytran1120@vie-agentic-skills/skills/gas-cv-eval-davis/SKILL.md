---
name: gas-cv-eval-davis
description: Use for /gas-cv-eval-davis. Use when scoring video object segmentation on DAVIS with region similarity and contour accuracy.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# DAVIS eval

DAVIS is a video mask benchmark. Frame mIoU on random stills is not the DAVIS number.

## Protocol

The semi-supervised task gives the first-frame mask and asks for the rest of the clip. Unsupervised DAVIS does not. Say which task.

The official scores are region similarity (J) and contour accuracy (F). Report the mean J, the mean F, and J&F if you claim the headline. Use the DAVIS evaluation code for the year you downloaded (2016 and 2017 are different). Do not average per-frame IoU in NumPy and call it J&F unless you have checked it against that tool on one sequence.

Sequences in val are whole videos (`gas-cv-video-data`). Do not split frames of one sequence across train and val.

## Checklist

- [ ] Semi-supervised or unsupervised, stated
- [ ] J and F from the official tool
- [ ] Year of the dataset stated
- [ ] No frame leakage inside a sequence
