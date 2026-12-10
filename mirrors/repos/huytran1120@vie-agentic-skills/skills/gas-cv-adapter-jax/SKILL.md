---
name: gas-cv-adapter-jax
description: Use for /gas-cv-adapter-jax. Use when the existing vision model is JAX or Flax and eval must not recompile every step.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# JAX and Flax adapter

Implement `gas-cv-adapter-template`. The model stays in JAX.

```python
import jax
variables = flax.serialization.from_bytes(model, open(path, "rb").read())
```

The loader your repo already uses wins over `from_bytes` if they differ. Do not invent a checkpoint key.

`jax.jit` the apply function once. Calling `jit` inside the frame loop recompiles. Donate no buffers you still need to read.

Batch on device. A single image is shape the apply function was traced with. A shape change retraces. Fix the size.

NumPy on the host is where you turn outputs into `xyxy` pixels. Remember NHWC versus NCHW as that repo defines it. Print one shape.

## Checklist

- [ ] jit once
- [ ] Fixed input shape
- [ ] Their checkpoint loader
- [ ] Adapter returns pixels on the original frame
