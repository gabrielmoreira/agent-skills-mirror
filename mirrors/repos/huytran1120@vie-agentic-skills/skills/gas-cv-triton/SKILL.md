---
name: gas-cv-triton
description: Use for /gas-cv-triton. Use when serving a vision model from an NVIDIA Triton model repository.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Triton

When to choose Triton versus one FastAPI process is `gas-cv-model-serving`. This skill is the repository.

## Layout

A model lives in `model_repository/<name>/<version>/` with a `config.pbtxt` next to the name folder. The platform is the one you exported (`tensorrt_plan`, `onnxruntime_onnx`). Follow the Triton model-repository page for the server version you run. Do not guess the platform string.

`max_batch_size` is greater than 0 only when the graph has a dynamic batch dimension. A static batch of 1 will not dynamic-batch.

```bash
tritonserver --model-repository=/models
```

Client: `tritonclient.http` or grpc, pinned to the server version. Input name and dtype come from the config, not from a PyTorch keyword.

## Check

The same images as the ONNX or engine val (`gas-cv-tensorrt`, `gas-cv-metrics`). Health is Triton's live and ready endpoints, not a guess that the process started.

## Checklist

- [ ] Platform string matches the file you exported
- [ ] Dynamic batch only if the graph allows it
- [ ] Client version pinned to the server
- [ ] Val images match the unserved model
