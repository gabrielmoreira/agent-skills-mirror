---
name: gas-cv-optimizers
description: Use for /gas-cv-optimizers. Use when choosing AdamW or SGD for a vision model, including weight decay.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Optimizers

Match the optimizer the checkpoint was trained with before you invent a new one. A fine-tune that swaps AdamW for SGD and also changes the learning rate is two changes (`gas-cv-ablations`).

## Defaults

- Transformers and many classifiers: `torch.optim.AdamW`. Do not apply weight decay to bias and norm parameters if the recipe excludes them.
- Some detectors: SGD with momentum. Ultralytics accepts `optimizer=AdamW` or `SGD` when that argument exists in the version you pin. Check the settings page.

```python
opt = torch.optim.AdamW(params, lr=lr, weight_decay=wd)
```

One optimizer. A second optimizer on the same parameters needs a reason you can write in one sentence (a head at a different rate). If you cannot, use one rate (`gas-cv-lr-schedule`).

## Checklist

- [ ] Same family as the original recipe, or the swap is the only change
- [ ] Weight decay is not applied twice (in the optimizer and again in the trainer)
- [ ] Parameter groups are printed once
- [ ] Val metric, not train loss, selects the weights
