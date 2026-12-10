---
name: gas-cv-tensorrt
description: Use for /gas-cv-tensorrt. Use when building a TensorRT engine for a vision model on a specific NVIDIA GPU.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# TensorRT

`gas-cv-export-runtimes` says an engine is not portable. This skill is the build.

## Ultralytics

```bash
yolo export model=best.pt format=engine device=0
```

Run that on the GPU that will serve. An engine built on a desktop 4090 does not load on a Jetson (`gas-cv-edge-deploy`).

## ONNX to engine

`trtexec` ships with TensorRT:

```bash
trtexec --onnx=model.onnx --saveEngine=model.plan --fp16
```

Use the `trtexec` next to the TensorRT version on that machine (`trtexec --help` if a flag fails). Dynamic shapes need an explicit min/opt/max profile. A static ONNX is simpler and is the right first engine.

## Check

Compare a batch of val images between PyTorch and the engine (`gas-cv-metrics`). FP16 can move boxes by a pixel. If mAP falls through the gate, do not ship the engine. INT8 needs a calibration set. That is PTQ, not `gas-cv-qat`, unless you trained fake-quant.

## Checklist

- [ ] Built on the target GPU
- [ ] FP16 or INT8 stated
- [ ] Val metric versus the original weights
- [ ] Input size fixed to the export `imgsz`
