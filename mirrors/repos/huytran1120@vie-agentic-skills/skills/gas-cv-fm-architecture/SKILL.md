---
name: gas-cv-fm-architecture
description: Use for /gas-cv-fm-architecture. Use when designing an in-house vision foundation model family, the training repo layout, or a compute and cost plan for pretraining.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Foundation architecture

Name the encoder before you name the cluster.

## Model family

Keep one vision tower so every head shares a checkpoint:

| Piece | Role | Shipped as |
|---|---|---|
| Patch embed + ViT | The encoder | `encoder` weights |
| Optional text tower | Contrastive alignment only | `text` weights, separate file |
| Linear probe, detection head, segment head | Downstream | Not inside the encoder file |

- Record patch size, resolution, width, depth, and embedding dim in `configs/family.yaml`. Those are the contract.
- A new patch size is a new family. Positional embeddings do not transfer without an interpolation you tested.
- Token count is `(height / patch) * (width / patch)` plus a class token if you use one. Doubling resolution quadruples tokens. Put that in the cost note.
- Heads read a named tensor (class token, or a feature map). If you cannot name the tensor, do not attach the head (`gas-cv-fm-adaptation`).

Start from a small ViT (timm names such as `vit_small_patch16_224`) for iteration 0. Scale up only after a probe beats the baseline you wrote down.

Published recipes, not copies of their weights into your license: MAE https://github.com/facebookresearch/mae , DINOv2 https://github.com/facebookresearch/dinov2 , OpenCLIP https://github.com/mlfoundations/open_clip . Using their released checkpoints is `gas-cv-vision-language`.

## Repo

```text
vision-foundation/
  configs/family.yaml
  data/ledger/          # license rows, not pixels
  data/manifests/       # shard lists and version pins
  src/pretrain/
  src/adapt/
  src/eval/
  src/serve/
  registry/             # or MLflow
  evals/suites/
```

Pixels and tars stay out of git. The manifest hash is what git stores (`gas-cv-fm-data-shards`).

## Compute plan

Measure one step on the target GPU. Do not estimate step time from a blog.

```text
gpu_hours = steps * (seconds_per_step / 3600) * gpu_count
images_seen = steps * global_batch
cost = gpu_hours * dollars_per_gpu_hour
```

`dollars_per_gpu_hour` comes from the account invoice or the instance price the user pasted. If you do not have it, report GPU-hours and stop. Do not invent a cloud price.

Write the cap into the iteration sentence (`gas-cv-foundation-flywheel`). The job dies at the cap.

This is the cluster cost log. Do not add a second skill. After the run, record GPU-hours from the scheduler (Slurm `Elapsed` times GPU count, or the cloud invoice). Compare that to the cap. If you do not have a dollar rate, stop at GPU-hours. Inference cost per image is `gas-cv-infer-cost`, not this plan.

## Checklist

- [ ] Family yaml has patch, resolution, dim, depth, width
- [ ] Encoder file does not contain task heads
- [ ] First run is the small proxy
- [ ] Step time measured on the target GPU
- [ ] GPU-hour cap written down
- [ ] Dollars only if the user supplied a rate
