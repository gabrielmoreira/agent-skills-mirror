---
name: gas-cv-reproducibility
description: Use for /gas-cv-reproducibility. Use when making an existing vision training or eval run rerunnable: pins, seeds, commands, data versions, and checkpoints.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Reproducibility

A metric without a command cannot be compared to next week's metric.

## Pin the run

Save next to the checkpoint:

- git commit, and whether the tree was dirty
- `pip freeze` or the lockfile hash for torch, the vision library, and CUDA or the CPU wheel
- data version or the hash of the split lists (`gas-cv-fm-data-shards` if they use shards, otherwise the split file hash)
- the full command line
- seed for Python, NumPy, and PyTorch
- the eval command that produced the number you will quote

```python
import random
import numpy as np
import torch
random.seed(seed)
np.random.seed(seed)
torch.manual_seed(seed)
```

`torch.use_deterministic_algorithms(True)` can throw on ops that have no deterministic kernel. If you turn it on, record that. If a kernel refuses, say the run is seeded but not bitwise deterministic. Do not hide the exception.

`cudnn.benchmark = True` makes convolution timing nondeterministic. Turn it off when you are comparing two ablations (`gas-cv-ablations`). Leave it on for a latency bakeoff and say so.

## Eval is a separate command

Training's last printed mAP can use a different preprocess than `val`. The number in the model card is the one from the eval command, loaded from the saved weights (`gas-cv-framework-map`).

## Their repo

Do not introduce a new experiment server if they already have W&B, MLflow, or a `runs/` folder. Write the same fields into the system they have. Ultralytics writes `runs/.../args.yaml`. MLflow is in `gas-cv-fm-continuous-training`. A markdown log is enough if they have nothing.

## Done when

A coworker can rerun eval from the note and land on the same metric within the seed noise you measured.
