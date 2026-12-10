---
name: gas-cv-litert-android
description: Use for /gas-cv-litert-android. Use when running a TFLite or LiteRT vision model in an Android app.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Android LiteRT

LiteRT is the current name of TensorFlow Lite. Export is `gas-cv-export-runtimes` (`format=tflite`). This skill is the app.

## App

Follow the LiteRT Android quickstart for the version you pin. Older docs use the `org.tensorflow:tensorflow-lite` artifact and `Interpreter`. If that coordinate fails, use the artifact the current LiteRT page names. Do not invent a Gradle line.

Input layout and normalization match the export. NNAPI or GPU delegates are a second measurement (`gas-cv-performance`), not the first run. The first run is CPU on a named phone, compared to desktop val (`gas-cv-metrics`).

A model that expects 640 input will not accept a camera buffer you forgot to resize.

## Checklist

- [ ] Dependency taken from the LiteRT doc you pinned
- [ ] Input size and scale match export
- [ ] Phone val against desktop
- [ ] Delegate change is its own measurement
