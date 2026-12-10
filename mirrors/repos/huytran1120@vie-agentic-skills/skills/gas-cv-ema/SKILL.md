---
name: gas-cv-ema
description: Use for /gas-cv-ema. Use when averaging weights with EMA or SWA and evaluating those averages.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# EMA and SWA

An average of recent weights is often the checkpoint you should score. The raw last step is noisier.

## If the trainer already does it

Ultralytics training already keeps an EMA on current releases, and `best.pt` is the weights the val metric selected. Do not wrap a second EMA around that loop. Read the trainer docs for the version you pin and score the file it tells you to deploy.

## Your own loop

Exponential moving average: a copy of the parameters, updated every step with a decay you record (0.999 is a common start, not a law). Evaluate the copy.

Stochastic weight averaging uses the torch helpers:

```python
from torch.optim.swa_utils import AveragedModel, update_bn
swa = AveragedModel(model)
# call swa.update_parameters(model) on the epochs you chose
update_bn(loader, swa, device=device)
```

`update_bn` before you eval, or the batch-norm running stats belong to the unaveraged model. SWA and a new learning-rate schedule in one run is two changes.

## Checklist

- [ ] You are not double-averaging a trainer that already does EMA
- [ ] The eval loads the averaged weights
- [ ] Decay or the SWA epoch range is recorded
- [ ] Batch-norm updated before SWA eval
