---
name: gas-cv-deepstream
description: Use for /gas-cv-deepstream. Use when building a multi-stream NVIDIA DeepStream pipeline around an exported vision model.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# DeepStream

Export and the `nvinfer` file are `gas-cv-adapter-nvidia`. This skill is the pipeline on the device.

## Run

Use the sample app that ships with the DeepStream version on the box (`deepstream-app -c` and the config from that sample). A pipeline pasted from an older major version fails on element names. Do not invent a `gst-launch` string.

The config points at the engine built for this GPU (`gas-cv-tensorrt`), the label file, and the input size. Several streams use the mux the sample uses. A batch larger than the engine's batch will not start.

## Check

FPS from DeepStream's own display, after warmup (`gas-cv-performance`). People in the frame still follow `gas-cv-recipe-site-camera` or `gas-cv-consent`. The SDK does not remove that.

## Checklist

- [ ] Sample and config match this DeepStream version
- [ ] Engine built on this GPU
- [ ] FPS measured on the device
- [ ] People are not identified unless a consent skill already allows it
