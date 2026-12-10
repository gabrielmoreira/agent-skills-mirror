---
name: gas-cv-fm-evaluation
description: Use for /gas-cv-fm-evaluation. Use when scoring an in-house vision encoder on standard benchmarks or an internal suite, setting regression gates, or writing a model card.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Evaluation harness

A checkpoint is not promoted because training ended. It is promoted because a frozen suite passed gates that were written before the run.

## Suites

| Suite | What it measures | Protocol note |
|---|---|---|
| ImageNet-1k val | Classification top-1 | Center crop and resize must match the model card you claim to compare against. 224 and 256 are not the same number. |
| COCO val | Detection or instance mask mAP 0.5:0.95 | `gas-cv-metrics`. Say the head. |
| ADE20K val | Semantic mIoU | Nearest-neighbor labels. Ignore index documented. |
| Retrieval (COCO captions or Flickr30k) | Recall at 1 and 5 | Only for a text tower. |
| Internal slices | The failures you collected | Fixed image list, versioned with the suite |

You may only report a public number on a split you did not train on. ImageNet's train set is not a score.

If the benchmark license does not allow your use, do not download it. The internal suite is enough to gate a release. Say the public number is missing.

## Gates

`evals/suites/promote.yaml` is edited in a commit that does not also change the checkpoint:

```yaml
data_version: "2026-04-02"
max_drop_vs_promoted:
  internal_probe: 0.01
  imagenet_top1: 0.005
min_absolute:
  internal_probe: 0.55
```

The deltas are the product's, written by a person. Do not invent a tolerance in the training script. The eval job reads the yaml and exits non-zero on a miss. The flywheel treats that as reject.

Run eval off the training process, from the saved checkpoint, so a bug in the train loop's metric cannot grade itself.

## CI

This is the regression gate in CI. Do not add a second skill.

The job checks out the commit, loads the candidate weights, runs the frozen suite, and exits non-zero when `promote.yaml` fails. It does not download a test split, and it does not retune thresholds. A green train log is not a green gate. Dataset protocol cards (`gas-cv-eval-coco` and the others) are what the job is allowed to call.

## Model card

Same change as the promotion. Sections:

- name, date, code commit, data version
- family yaml (patch, resolution, dim)
- licenses of the data, and the non-goals (not a face identifier, not a medical device, unless that is actually in scope)
- metrics copied from the eval JSON, with the suite version
- known failure slices
- who may use the weights

Do not paste a metric that is not in the JSON.

## Checklist

- [ ] Suite lists are frozen before the run
- [ ] Public protocol (crop, size) written next to any public number
- [ ] Gate yaml not edited in the same commit as the weights
- [ ] Eval process loads the checkpoint from disk
- [ ] Model card matches the JSON
- [ ] Train images are not in the score
