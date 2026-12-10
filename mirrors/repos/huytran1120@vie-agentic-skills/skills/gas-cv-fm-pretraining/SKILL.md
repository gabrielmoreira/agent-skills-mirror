---
name: gas-cv-fm-pretraining
description: Use for /gas-cv-fm-pretraining. Use when choosing or running self-supervised or image-text pretraining for an in-house ViT, including MAE, DINO-style, and CLIP-style objectives.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Pretraining objectives

Pick the objective that matches the iteration sentence. Do not train all three.

| You need | Objective | Start from |
|---|---|---|
| A spatial encoder, labels are scarce | Masked autoencoder (MAE) | https://github.com/facebookresearch/mae |
| Dense features, no text | Teacher-student, DINO / DINOv2 style | https://github.com/facebookresearch/dinov2 |
| Image-text retrieval or zero-shot names | Contrastive CLIP-style | https://github.com/mlfoundations/open_clip |

Hyperparameters live in those repos' configs. Copy the yaml from the tag you pin. Do not retype learning rates from memory. If your batch or resolution differs, change one knob and record it.

## Patching

A ViT eats patches, not pixels.

```text
tokens = (resolution / patch_size) ** 2   # plus 1 if there is a class token
```

The MAE paper's well-known training setup masks a large fraction of patches (75% in that paper) and reconstructs pixels with a light decoder. The encoder never sees the masked tokens. Confirm the ratio in the config you actually launched.

DINO-style training uses two views of one image (global and local crops), a teacher that is an EMA of the student, and centering or a similar collapse guard. If the loss goes to zero in the first steps, the collapse guard is wrong. Stop. Open the DINOv2 config rather than removing the center term.

## CLIP-style

The batch is the set of negatives. Global batch size is part of the recipe, not a free memory knob. State it.

Pin a released `open_clip_torch`. On the v3 line the training module is:

```bash
torchrun --nproc_per_node 4 -m open_clip_train.main \
  --train-data "shards/train-{000000..000099}.tar" \
  --train-num-samples <count from the manifest> \
  --dataset-type webdataset \
  --batch-size 128 \
  --workers 4
```

The upstream development branch has been mid-refactor. If `import open_clip_train` fails, you are on a different version: use that version's README. Do not mix flags across majors. `--train-num-samples` must match the manifest, or the epoch length is a fiction.

Contrastive runs need captions. MAE does not. Do not point a CLIP job at shards with empty captions (`gas-cv-fm-data-curation`).

A sigmoid loss, latent-target prediction, native aspect ratio, or a language decoder are not this table. Those decisions are `gas-cv-frontier-router`.

## Scaling

Do not quote a law you have not fit.

1. Run at least three proxies (small width, or a data subset) with measured loss and images seen.
2. Plot loss against log(data) and log(GPU-hours).
3. The next run stays a short step beyond the last measured point.
4. Stop if the proxy probe (`gas-cv-fm-adaptation` linear probe) does not move. More pretraining is not the fix for a broken head.

## Checklist

- [ ] One objective
- [ ] Config file is from the pinned official tag, plus a diff
- [ ] Patch size and resolution match `configs/family.yaml`
- [ ] Sample count matches the data version
- [ ] Collapse or NaN stops the run
- [ ] Next scale step is justified by a measured proxy
