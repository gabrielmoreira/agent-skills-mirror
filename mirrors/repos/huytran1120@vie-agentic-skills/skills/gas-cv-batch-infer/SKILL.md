---
name: gas-cv-batch-infer
description: Use for /gas-cv-batch-infer. Use when scoring or transforming a large image set offline, not one live frame.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Batch inference

A live camera is `gas-cv-realtime-camera`. Embedding backfill for the foundation encoder is `gas-cv-fm-embeddings-platform`. This skill is a batch of images or video frames through a task model.

## Run

Fix the batch size after a memory measurement (`gas-cv-performance`). Write outputs next to an image id, the checkpoint id, and the preprocess version (`gas-cv-data-contract`). A job that dies in the middle must resume from the last id, not rewrite finished rows.

Do not apply train augmentation. Do not mix val images into a pseudo-label dump that later becomes train without `gas-cv-auto-label`.

Throughput is images per second after warmup. Quote it with the GPU name.

## Checklist

- [ ] Batch size fits, measured
- [ ] Resume from the last successful id
- [ ] Checkpoint id on every output row
- [ ] No train augmentation
