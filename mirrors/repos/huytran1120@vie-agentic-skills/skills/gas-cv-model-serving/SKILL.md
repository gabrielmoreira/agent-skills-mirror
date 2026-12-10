---
name: gas-cv-model-serving
description: Use for /gas-cv-model-serving. Use when serving a vision model behind an HTTP API or NVIDIA Triton, including startup loading, limits, and health checks.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Serving vision models

The server loads weights at process start and calls the same preprocess as training. It does not train, and it does not download weights on the first user request if you can avoid it.

## FastAPI (single model, one team)

```bash
pip install fastapi uvicorn python-multipart
```

```python
from fastapi import FastAPI, File, UploadFile, HTTPException
import numpy as np
import cv2

app = FastAPI()
model = None  # load in startup from the weight path in config

@app.on_event("startup")
def load():
    global model
    from ultralytics import YOLO
    model = YOLO("best.pt")

@app.get("/healthz")
def healthz():
    return {"ok": model is not None}

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    raw = await file.read()
    if len(raw) > 8_000_000:
        raise HTTPException(413, "image too large")
    arr = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_COLOR)
    if arr is None:
        raise HTTPException(400, "not an image")
    results = model.predict(arr, verbose=False)
    boxes = results[0].boxes
    return {
        "xyxy": boxes.xyxy.cpu().tolist() if boxes is not None else [],
        "conf": boxes.conf.cpu().tolist() if boxes is not None else [],
        "cls": boxes.cls.cpu().tolist() if boxes is not None else [],
    }
```

`on_event("startup")` still works. On newer FastAPI, a lifespan context is preferred. Use whichever the installed FastAPI template in the repo already uses. Do not block the event loop with a long GPU call if the process also serves health checks under load. A single worker and a small thread pool, or a separate worker process, is the simple fix. Measure p95 before adding a queue.

## Contract

- Max upload bytes, max side length, allowed types.
- Auth if the service is not on localhost.
- Class names returned with ids.
- Model version (file hash or git tag) on `/healthz`.
- Do not log raw images of people by default. Log sizes, timings, and error codes.
- Timeouts on the client. A stuck CUDA call needs a process restart policy.

## Triton

Use Triton when you have several models, dynamic batching, or a GPU shared by many clients. A one-model internal tool does not need Triton. The repository, `config.pbtxt`, dynamic batch, and the client are `gas-cv-triton`.

## Checklist

- [ ] Weights loaded at startup
- [ ] Size limit and decode failure return 4xx
- [ ] Health reports model version
- [ ] Preprocess matches train
- [ ] People images are not dumped into logs
- [ ] p95 latency measured with concurrent requests before you claim a throughput
