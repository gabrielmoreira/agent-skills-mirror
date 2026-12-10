---
name: gas-cv-web-infer
description: Use for /gas-cv-web-infer. Use when running a vision model in the browser with ONNX Runtime Web or WebGPU.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Browser inference

The ONNX file is `gas-cv-export-runtimes`. This skill is the browser session.

## Runtime

Pin `onnxruntime-web`. Create the session the way that version's README shows. The WebGPU provider name has changed across releases. Use the string `ort.env` or the docs list for the version you installed. If WebGPU is missing, fall back to WASM and say so. Do not claim GPU in the browser because the desktop export was fast.

Preprocess in the browser must match the export (RGB, layout, scale). A wrong scale looks like a dead model (`gas-cv-adapter-onnx`).

The model file is an asset you are allowed to ship (`gas-cv-license`). Do not put a private checkpoint in a public site.

## Check

The same ten images as server val, in the browser, and compare scores (`gas-cv-metrics`). Latency is on a named laptop, not the training GPU (`gas-cv-infer-cost`).

## Checklist

- [ ] Package version pinned
- [ ] Provider string taken from that version
- [ ] Preprocess matches export
- [ ] Ten images compared to server val
