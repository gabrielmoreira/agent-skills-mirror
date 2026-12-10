---
name: gas-cv-failure-mining
description: Use for /gas-cv-failure-mining. Use when clustering or grouping an existing model's mistakes so the team can name failure modes and label the next batch.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Failure mining

Start from the false positives and false negatives `gas-cv-error-analysis` already saved. Mining without that list just re-describes the whole val set.

## Group them

1. Embed the crop (the box, or the whole image for classification) with a frozen encoder they already run, or DINOv2 via `gas-cv-vision-language`. Do not train the encoder for this.
2. Cluster the error crops only. K-means or a manual sort of 100 images is enough. Record k.
3. Name each cluster in words a labeler understands: "helmet on the floor", "motion blur", "occluded by a hand", "wrong class in the guide".
4. Count clusters. The largest named cluster is the next `gas-cv-improve-loop` hypothesis.

Do not auto-assign a new class id from the cluster. A human confirms (`gas-cv-labeling`).

## Production misses

If they log live failures, use the same names. Cap the review queue (`gas-cv-fm-continuous-training`). A dump of every low-confidence box is not a cluster.

## Privacy

Crops of people stay in the access regime of the original frames. Do not upload the cluster board to a public tracker. Do not build an identity index (`gas-cv-faces`).

## Done when

A short note lists cluster name, count, and the skill you will use next (labels, threshold, tiling, or data from that camera).
