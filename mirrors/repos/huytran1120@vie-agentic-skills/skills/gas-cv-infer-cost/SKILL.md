---
name: gas-cv-infer-cost
description: Use for /gas-cv-infer-cost. Use when computing the money or GPU-time cost of one vision inference.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Cost per inference

Training GPU-hours are `gas-cv-fm-architecture`. Latency is `gas-cv-latency-accuracy`. This skill is the cost of a prediction.

## Compute

Images per hour from a measured run (`gas-cv-performance`), not a peak FPS from one warm frame. GPU dollars per hour from the invoice or the instance price the user pasted. If you do not have a price, report GPU-seconds per image and stop. Do not invent a cloud price.

```text
cost_per_image = dollars_per_gpu_hour / images_per_hour
```

Include the streams or the batch you actually serve (`gas-cv-stream-scale`). A batch of 16 that you never use in production is the wrong denominator. Say what is excluded (storage, camera, human review).

## Checklist

- [ ] Images per hour measured
- [ ] Dollar rate from the user or the invoice, or omitted
- [ ] Denominator matches production batch or stream count
- [ ] Exclusions listed
