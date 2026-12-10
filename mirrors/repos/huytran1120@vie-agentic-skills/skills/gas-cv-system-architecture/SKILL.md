---
name: gas-cv-system-architecture
description: Use for /gas-cv-system-architecture. Use when scaffolding a computer vision project, splitting data, train, inference, and serving, or deciding how a vision pipeline is structured.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Vision project skeleton

Lay out the system before downloading weights. One repo can train and serve. The training code must not import the web server.

## Layout

```text
vision-project/
  data/                 # gitignored images and labels
  configs/
    data.yaml           # Ultralytics dataset file, or your equivalent
  src/
    data.py             # readers, splits, label checks
    train.py
    predict.py          # one image or a folder, no HTTP
    serve.py            # HTTP only, loads predict
  tests/
    test_labels.py
    test_preprocess.py
  pyproject.toml        # or requirements.txt with pins
  README.md
```

## Checklist before training

1. **Task and metric** named (`gas-cv-metrics`).
2. **Split** is by source (video, camera, patient, site), not by random frames from the same clip. Leakage makes mAP look finished.
3. **Label audit:** class counts, empty images, boxes outside the frame, duplicate file names.
4. **Input contract:** color order, resize, `imgsz`, normalization. The same function runs in train and serve.
5. **Weights** load once at process start.
6. **Secrets** (dataset URLs, API keys) stay in the environment, not in the repo.
7. **People in frame:** purpose, consent or notice, and how long images and embeddings are kept.

## Process boundaries

| Process | Does | Does not |
|---|---|---|
| `train.py` | Fit, validate, write `runs/` | Bind a port |
| `predict.py` | Load weights, run N images, print timings | Know about HTTP |
| `serve.py` | Auth, size limits, call predict | Resize differently than train |
| Edge loop | Capture, drop stale frames, infer | Retrain |

## Config to keep in one file

- class names and order
- image size
- score and NMS thresholds
- weight path
- device (`cpu`, `0`, or Jetson)

Change thresholds in config. Do not scatter `0.25` through the server.

## Dependency rule

Pin `torch`, `torchvision`, `ultralytics`, `opencv-python` (or `opencv-python-headless` on servers), and `transformers` together. A floating `pip install` on a Jetson will pull a desktop CUDA wheel and break the device. See `gas-cv-edge-deploy`.

## Done when

- A new checkout can run `predict.py` on one committed sample (tiny image, not a private dataset).
- Train and serve share the preprocess function, covered by a test.
- The README states the task, the metric, and the weight file. It does not claim an accuracy that was not measured.
