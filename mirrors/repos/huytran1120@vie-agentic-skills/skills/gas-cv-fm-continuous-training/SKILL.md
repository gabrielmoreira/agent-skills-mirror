---
name: gas-cv-fm-continuous-training
description: Use for /gas-cv-fm-continuous-training. Use when closing the loop on an in-house vision model with production failures, active learning, a model registry, shadow or A/B deploy, and drift checks.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Continuous training

This is the bookkeeping between iterations. The train command itself is `gas-cv-fm-distributed-train`. The decision to run it is `gas-cv-foundation-flywheel`.

## Failures and production feedback

This is the capture path. Do not add a second feedback skill.

Log misses with a reason code: wrong class, missed small object, new camera, corrupt frame, drift. One record is: image hash or path, camera or account id, model id, score, predicted class or box, reason code, time. Store the pixels only if the privacy note allows (`gas-cv-privacy-redaction`, `gas-cv-labeling`). A path plus a hash is enough when the pixels already live in the data lake.

Cap the queue. A million unreviewed frames is not a dataset. A human samples the queue. Do not train on every logged frame.

## Active learning

This is the active-learning procedure for a task model and for the foundation loop. Do not add a second skill.

Each cycle, add a bounded batch (a count you can review, not "the rest of the lake"):

- uncertain: smallest margin or highest entropy on the head you serve
- disagreement: two checkpoints disagree on the class or the box
- diverse: far from embeddings you already labeled (`gas-cv-fm-data-curation`)
- balanced across reason codes and classes, so one rare class does not fill the queue (`gas-cv-long-tail`)

Send that batch to humans (`gas-cv-labeling`). Pseudo-labels do not skip the human for a gate set (`gas-cv-auto-label`). The gate set is only human labels or a public val split.

## Cadence

Write it down, then follow it:

- adapt or distill on a schedule you can staff (for example a weekly head update)
- continued pretraining only when the ledger grew by a threshold you set, or a probe has been flat and the iteration sentence says more data

Do not pretrain because a dashboard looked idle.

## Registry

This is the model registry for a task checkpoint and for the encoder. Do not add a second registry skill.

One row per checkpoint. MLflow is fine if it is already the store:

```python
import mlflow
mlflow.set_experiment("vision-foundation")
with mlflow.start_run():
    mlflow.log_param("data_version", data_version)
    mlflow.log_param("code_commit", commit)
    mlflow.log_metric("internal_probe", score)
```

Minimum columns if you do not have MLflow: id, parent id, data version, commit, eval json path, stage (`train`, `shadow`, `promoted`, `rejected`).

Promotion is a stage change after `gas-cv-fm-evaluation` passes and shadow holds. Training finished is not a stage change.

## Shadow and A/B

This is the shadow deployment. Do not add a second skill.

1. Shadow: the promoted model still answers. The candidate logs its output and does not serve it. Compare agreement and the internal slices on the same frames.
2. A/B: only after shadow did not breach the gate. Split traffic on an account or camera id, not on a random frame from the same video (that leaks).
3. End the shadow by promoting or rejecting. A candidate that stays in shadow forever is not a release.

## Rollback

This is the rollback playbook.

- The previous promoted id is the rollback target. Load it and run the same eval JSON path before you send traffic back.
- Keep the rejected weights. Deleting them removes the evidence.
- Record who rolled back, the id restored, and the gate that failed.
- Do not retrain as the rollback. Retrain is the next iteration, after the restored id is serving.

## Drift

This is the drift check. Do not add a second skill.

Watch, do not auto-retrain on a wiggle:

- mean embedding shift versus the promotion window
- prediction entropy
- input resolution and the fraction of decode failures

A threshold is a number you set from a quiet week of production, written in the suite. When it trips, open a flywheel iteration. Do not launch pretraining from the alert alone.

## Checklist

- [ ] Failure reasons are a fixed enum
- [ ] Human queue is capped
- [ ] Gate labels are human or a public val split
- [ ] Registry has data version and commit
- [ ] Shadow before A/B
- [ ] Rollback id still loads
