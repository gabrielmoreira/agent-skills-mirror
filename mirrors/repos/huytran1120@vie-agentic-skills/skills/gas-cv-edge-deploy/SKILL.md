---
name: gas-cv-edge-deploy
description: Use for /gas-cv-edge-deploy. Use when deploying a vision model to a Raspberry Pi or NVIDIA Jetson, including camera input, ONNX or TensorRT, and install constraints.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Edge deployment

The device is the constraint. Pick the model scale on the device, not on a desktop GPU.

## Shared rules

- Load the model once. Time the steady-state loop, not the first frame (that frame compiles or caches).
- Input size is the export size (`gas-cv-export-runtimes`).
- Capture with `gas-cv-realtime-camera` and drop stale frames.
- Record FPS, latency, and the val metric of the **exported** file.
- Do not `pip install torch` from PyPI on a Jetson. You will get a wheel that does not match JetPack.

## Raspberry Pi

- 64-bit Raspberry Pi OS. Pi 5 is the realistic target for a small detector. Pi Zero is for classical CV or a tiny classifier.
- Camera: Picamera2 (`gas-cv-realtime-camera`), not the old `picamera` module.
- Install `opencv-python-headless` or the distro `python3-opencv`, not three OpenCV wheels.
- Runtime: ONNX Runtime CPU build, or the vendor accelerator runtime if the board has one (Hailo on some Pi AI kits). Use the runtime that matches the hat the user actually has. Do not invent a hat.
- Model: `yolo26n` exported to ONNX or NCNN if the Ultralytics export for that version lists it. INT8 if you measured the drop.
- Thermal: a Pi will throttle in a closed box. If FPS falls after a few minutes, that is heat, not a code regression. Measure with a heatsink path in mind.
- Motors and GPIO stay in `packs/domains/robotics`. The Pi vision loop does not bit-bang a motor driver.

## NVIDIA Jetson

- Install PyTorch from the NVIDIA wheel that matches the JetPack version on the board. The install line is on NVIDIA's Jetson PyTorch page for that L4T version. Copy it. Do not paraphrase a CUDA version.
- TensorRT is already on JetPack. Export `format="engine"` **on that Jetson**. Copying an `.engine` from a desktop 4090 will not load.
- `jtop` (package `jetson-stats`) shows clocks and power. Set a power mode on purpose and record it next to the FPS.
- Use a swap file only to survive the engine build. Inference should fit without swapping, or the FPS number is fake.

## Checklist

- [ ] Model scale chosen for the device (`n` before `m`)
- [ ] Export ran on the target, or ONNX Runtime CPU was the plan
- [ ] First-frame time excluded from FPS
- [ ] Camera drop policy in place
- [ ] Jetson torch wheel matches JetPack
- [ ] Metric of the exported model, plus device FPS, both measured
