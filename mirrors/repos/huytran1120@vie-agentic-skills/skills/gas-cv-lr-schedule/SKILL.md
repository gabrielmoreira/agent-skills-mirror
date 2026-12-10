---
name: gas-cv-lr-schedule
description: Use for /gas-cv-lr-schedule. Use when choosing or debugging the learning-rate schedule for a vision training run.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Learning-rate schedule

`gas-cv-training` says to lower the rate when you unfreeze. This skill is the schedule itself.

## Pick one

Warmup for a few epochs, then cosine or a step drop. Ultralytics exposes this as `lr0`, `lrf`, `warmup_epochs`, and `cos_lr` on current trainers. Read the train settings page for the version you pin before you pass a flag. Do not invent `lr_schedule=cosine` if that key is not in `yolo settings` or the overrides list.

In your own loop, a cosine decay after a linear warmup is enough. Plot learning rate against epoch from the log. A schedule that never leaves the warmup is a bug.

## Rules

- One schedule change per run (`gas-cv-ablations`).
- If you cut the batch size, the rate does not automatically stay right. Treat that as its own run.
- The val metric picks the checkpoint, not the lowest training loss (`gas-cv-training`).

## Checklist

- [ ] The flag names exist in the installed trainer
- [ ] A plot or a log line shows the rate over epochs
- [ ] Batch size was not changed in the same run
- [ ] Early stop still watches val
