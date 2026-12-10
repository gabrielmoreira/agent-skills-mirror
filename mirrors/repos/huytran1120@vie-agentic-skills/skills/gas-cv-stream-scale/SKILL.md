---
name: gas-cv-stream-scale
description: Use for /gas-cv-stream-scale. Use when one service must run vision on many camera streams at once.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Many streams

One camera's capture thread is `gas-cv-realtime-camera`. This skill is the count of streams.

## Budget

Measure one stream first (`gas-cv-performance`): capture, preprocess, model. Divide the frame budget by that cost. That quotient is the stream count that fits on this GPU. A number from a slide is not the count.

Drop frames per stream instead of growing a queue. A late frame is worse than a skipped one for live use. DeepStream's mux is `gas-cv-deepstream` when you are already on that SDK. Otherwise one process, a bounded queue per stream, and the Triton or local batcher if the model supports a batch (`gas-cv-triton`).

People on the cameras follow `gas-cv-consent`. Scaling the pipeline is not permission to identify them.

## Checklist

- [ ] One-stream cost measured
- [ ] Stream count derived from that cost
- [ ] Queues are bounded
- [ ] Consent rules unchanged
