---
name: gas-cv-amp-debug
description: Use for /gas-cv-amp-debug. Use when mixed precision produces NaNs or a worse val score than FP32.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Mixed-precision debugging

`gas-cv-training` turns mixed precision off when you see NaNs. This skill finds which part broke.

## Loop

On current PyTorch, prefer `torch.amp`:

```python
scaler = torch.amp.GradScaler("cuda")
with torch.amp.autocast("cuda", dtype=torch.float16):
    loss = model(batch)
scaler.scale(loss).backward()
scaler.step(opt)
scaler.update()
```

bfloat16 on Ampere or newer often does not need a scaler. FP16 does. A scaler with bfloat16 is harmless. A missing scaler with FP16 overflows.

## When it NaNs

1. Rerun the same batch in FP32. If FP32 is also NaN, the bug is the loss or the data (`gas-cv-loss-debug`), not AMP.
2. If only FP16 fails, cast the offending op (often a loss, a norm, or a softmax) in FP32 inside the autocast region.
3. Do not drop the learning rate and disable AMP in one edit.

Pretraining AMP at cluster scale stays `gas-cv-fm-distributed-train`. This skill is the single-process failure.

## Checklist

- [ ] FP32 control on the same batch
- [ ] Scaler used with FP16
- [ ] The op you cast to FP32 is named
- [ ] Val compared after the fix
