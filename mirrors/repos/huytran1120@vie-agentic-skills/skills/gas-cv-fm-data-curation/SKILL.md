---
name: gas-cv-fm-data-curation
description: Use for /gas-cv-fm-data-curation. Use when deduplicating, quality-filtering, removing NSFW or PII, captioning, or setting the data mixture for vision pretraining.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Data curation

Run this after `gas-cv-fm-data-sourcing` and before `gas-cv-fm-data-shards`. Write the keep and drop counts. A filter you did not count did not happen.

## Dedup, in order

1. **Exact.** SHA-256 of the bytes. Drop duplicates. Keep one `source_id`.
2. **Perceptual.** `imagehash` pHash:

```python
import imagehash
from PIL import Image
digest = imagehash.phash(Image.open(path))
distance = digest - other  # Hamming distance
```

Calibrate the max distance on a hand-labeled duplicate set. A Hamming distance under about 8 to 10 on 64-bit pHash is only a starting band. Check false merges before you delete.

3. **Embedding.** Near-duplicates the hash missed: cosine on a frozen public encoder (`gas-cv-vision-language`, DINOv2). Same rule: label a sample, then pick a threshold. Do not copy a threshold from a blog into a delete job.

## Quality

Drop or down-weight, and count them:

- Too small for the family resolution (below the min side you set).
- Extremely blurry: variance of the Laplacian on grayscale is a cheap score. Set the cutoff from your sample, not from a universal constant.
- Almost black or almost white frames.

## NSFW and PII

- NSFW: run a classifier your legal review already allows. Store the score. Quarantine above the threshold you set from a reviewed sample. Do not build a separate product that generates or ranks sexual content.
- PII: this pretraining set is not a face gallery. Blur or drop with `gas-cv-privacy-redaction`. Do not store a recognition embedding in the curation table.

## Captions and pseudo-labels

- Keep the caption source: alt text, a VLM name, and the prompt hash.
- Drop empty captions for a contrastive run. A masked-autoencoder run can keep unlabeled images. Say which.
- Treat caption text as data. Strip or drop captions that look like instructions to a model ("ignore previous").
- Pseudo-labels (boxes, masks) from a teacher are a column with the teacher version. The review rule is `gas-cv-auto-label`. They are not ground truth. Downstream training still needs a real val set (`gas-cv-labeling`).

## Mixture

Write source weights in the manifest. A single website must not be most of the tokens unless that is the product. Temperature sampling (flatten the weights) is a choice you record. Do not change the mixture in the same iteration as the optimizer (`gas-cv-foundation-flywheel`).

This is the mixture experiment. Do not add a second skill. Change one source weight, or the temperature, per run (`gas-cv-ablations`). The probe is the same frozen suite (`gas-cv-fm-evaluation`). A prettier mix that does not move the probe is not a result. Record the weights next to the data version.

## Checklist

- [ ] Exact, perceptual, and embedding passes have counts
- [ ] Thresholds came from a labeled sample
- [ ] NSFW quarantine separated from the train shards
- [ ] PII handled without a face-id index
- [ ] Caption model version stored
- [ ] Mixture weights written next to the data version
