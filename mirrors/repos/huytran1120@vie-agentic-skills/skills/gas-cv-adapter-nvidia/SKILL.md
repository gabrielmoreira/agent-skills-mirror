---
name: gas-cv-adapter-nvidia
description: Use for /gas-cv-adapter-nvidia. Use when a vision model is exported with NVIDIA TAO and run with DeepStream.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# TAO and DeepStream

Training or export is TAO. The live video path is DeepStream. Do not reimplement either in raw PyTorch if the project already uses them.

## TAO

The CLI changed across toolkit versions (`tao` versus the older launcher). Run `tao --help` on the version installed and follow that version's notebook for the task (detection, classification). Copy its export spec to ONNX or TensorRT. Do not invent a spec key.

Export on a note of the GPU you will deploy (`gas-cv-tensorrt`). An engine from another GPU will not load.

## DeepStream

A primary detector is an `nvinfer` config. The fields that matter are the engine or ONNX path, the label file, the input size, and `network-mode` (FP32, FP16, or INT8). The file name in the samples is often `config_infer_primary.txt`. Use the sample that matches the DeepStream version on the box. A pipeline from DeepStream 5 pasted into DeepStream 7 will fail on element names.

Measure FPS with DeepStream's own fps display, on the device, after the engine is warm (`gas-cv-performance`).

## Limits

DeepStream on a site camera still follows `gas-cv-recipe-site-camera` if people are in frame. The SDK does not remove that limit.

## Checklist

- [ ] TAO version's own export spec
- [ ] Engine built for the deploy GPU
- [ ] nvinfer config matches that DeepStream version
- [ ] Labels file class order matches training
