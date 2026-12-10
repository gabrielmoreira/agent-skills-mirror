---
name: gas-cv-data-versioning
description: Use for /gas-cv-data-versioning. Use when pinning a vision dataset with DVC or LakeFS so a training run can name the exact files.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Data versioning

Shard manifests for a foundation set are `gas-cv-fm-data-shards`. This skill is DVC or LakeFS for a dataset the task model trains on.

## DVC

```bash
dvc add data/images
git add data/images.dvc data/.gitignore
git commit -m "Pin image set"
dvc push
```

The `.dvc` file stays in git. The images do not. A later checkout plus `dvc pull` restores the bytes. The training record stores the `.dvc` hash or the git commit that contains it (`gas-cv-reproducibility`).

## LakeFS

Use `lakectl` from the LakeFS you installed. Commit the dataset on a branch, and store that commit id on the run. Do not invent a Python client call. If `lakectl --help` does not show a command you remember, use the one it lists.

## Rules

One training run names one data version. Changing labels without a new version hides the comparison (`gas-cv-ablations`). Val is inside that version, not a folder someone edited after the run.

## Checklist

- [ ] Images are not committed to git
- [ ] The run records the DVC hash or LakeFS commit
- [ ] A second machine can pull that version
- [ ] Label edits are a new version
