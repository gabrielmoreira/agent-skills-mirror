---
name: gas-cv-latency-accuracy
description: Use for /gas-cv-latency-accuracy. Use when choosing an accuracy versus latency tradeoff for an existing vision model, including image size, model scale, tiles, and quantization.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Latency versus accuracy

Pick a point on a curve you measured on the deploy device. A desktop FPS number is not that curve.

## One axis per run

| Axis | What you change | What you hold still |
|---|---|---|
| Image size | `imgsz` or the resize in their preprocess | weights family, threshold |
| Model scale | n versus s versus m, their framework's names | imgsz |
| Tiles | slice inference for small objects (`gas-cv-small-objects`) | weights |
| Quantization | FP16 or INT8 export (`gas-cv-export-runtimes`) | the graph you exported |
| Batch | 1 for a camera, larger for a folder | the device |

Warm up, then time steady state (`gas-cv-performance`). Report p50 and p95 if they serve online. Report images/sec if they batch.

Accuracy is the same val command every time (`gas-cv-metrics`). A faster model that skipped NMS is not faster at the task.

## Choose

Write the gate first: "p95 under 40 ms on the Jetson, small-object AP not below 0.15". The smallest model that passes both is the one to shadow. If none pass, the gate is the conversation, not a silent switch to the biggest weight.

## Done when

The table has device name, power mode if it is a Jetson (`gas-cv-edge-deploy`), latency, and the metric. One row is marked ship or shadow.
