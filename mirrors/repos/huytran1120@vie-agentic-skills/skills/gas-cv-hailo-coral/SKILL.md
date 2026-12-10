---
name: gas-cv-hailo-coral
description: Use for /gas-cv-hailo-coral. Use when compiling and running a vision model on a Hailo accelerator or a Coral Edge TPU.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Hailo and Coral

Raspberry Pi and Jetson are `gas-cv-edge-deploy`. These are the other accelerators. Each one wants a compiled file, not a raw PyTorch checkpoint.

## Hailo

Use the Hailo Dataflow Compiler and HailoRT from the SDK that matches the device. The compiled file is a HEF. If a command you remember is missing, use `hailortcli` or the compiler `--help` from that SDK. Do not invent a flag.

## Coral

Compile TFLite for the Edge TPU with the `edgetpu_compiler` from the Coral docs for that device. Runtime is libedgetpu, and `pycoral` when the Python examples for that release use it. A desktop TFLite file will not run the TPU ops.

## Check

Same images as the uncompiled model (`gas-cv-metrics`). Quantization can move scores (`gas-cv-qat` if you trained for it, otherwise post-training). Record the device name.

## Checklist

- [ ] Compiler and runtime from the same SDK release
- [ ] Compiled file, not the PyTorch weights
- [ ] Val versus the float model
- [ ] Device name recorded
