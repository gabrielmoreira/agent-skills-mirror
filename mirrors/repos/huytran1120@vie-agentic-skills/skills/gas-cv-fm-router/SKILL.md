---
name: gas-cv-fm-router
description: Use for /gas-cv-fm-router. Use when deciding which in-house vision foundation skill to open, including data, pretraining, patch size, stability, distributed training, adaptation, eval gates, release, or the embeddings platform.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Foundation router

If the user wants a full cycle, open `gas-cv-foundation-flywheel` and stop reading here. Otherwise open one row.

| Ask | Skill |
|---|---|
| What should the encoder be, where does code live, how many GPUs | `gas-cv-fm-architecture` |
| Can we download or ingest these images or videos | `gas-cv-fm-data-sourcing` |
| Dedup, blur, NSFW, captions, mix weights | `gas-cv-fm-data-curation` |
| Tars, WebDataset, data version pin | `gas-cv-fm-data-shards` |
| MAE, DINO-style, CLIP-style, patch size | `gas-cv-fm-pretraining`, then `gas-cv-fm-patch` |
| Loss spikes on a ViT | `gas-cv-fm-stability` |
| A scaling comparison | `gas-cv-fm-scaling` |
| Resize a position table or strip a head | `gas-cv-fm-checkpoint` |
| Average two checkpoints | `gas-cv-fm-merge` |
| New data must not wipe the old slice | `gas-cv-fm-continual` |
| Hand someone a checkpoint | `gas-cv-fm-release` |
| A frontier choice that is not MAE, DINO, or CLIP | `gas-cv-frontier-router` |
| torchrun, FSDP, DeepSpeed, resume, Slurm | `gas-cv-fm-distributed-train` |
| Linear probe, detection head, LoRA, distill | `gas-cv-fm-adaptation` |
| ImageNet, COCO, ADE20K, internal gate, model card | `gas-cv-fm-evaluation` |
| Failures, human labels, registry, shadow, drift | `gas-cv-fm-continuous-training` |
| Embeddings HTTP or batch feature job | `gas-cv-fm-embeddings-platform` |
| Boxes, masks, OCR, pose with an existing library | `packs/domains/computer-vision/ENGAGE.md`, not this sub-pack |

Using a published DINOv2 or CLIP checkpoint for features is `gas-cv-vision-language`. Training your own is this sub-pack.

Open one skill. Do not stack pretraining and a new data mixture and a new head in one iteration (`gas-cv-foundation-flywheel`).

## Checklist

- [ ] The ask matches one row
- [ ] A full cycle uses the flywheel instead of this table
- [ ] Downstream boxes stay in the parent domain
- [ ] You did not open a second foundation skill in the same pass

