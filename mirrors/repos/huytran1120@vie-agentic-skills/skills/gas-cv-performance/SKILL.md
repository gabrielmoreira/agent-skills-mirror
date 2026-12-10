---
name: gas-cv-performance
description: Use for /gas-cv-performance. Use when a computer vision pipeline is too slow or uses too much memory, after a measured baseline, including preprocessing, batching, and GPU sync.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Vision performance

Measure first. Optimize the stage that owns the time. A faster backbone does nothing if `cvtColor` and PNG decode dominate.

## Baseline

Time three numbers, steady state, after warmup:

| Number | Includes |
|---|---|
| Capture interval | Camera or decode only |
| Preprocess | Resize, color, normalize, host to device |
| Model | Forward, and NMS if it is on the host |

```python
import time
for _ in range(10):
    model.predict(frame, verbose=False)  # warmup
t0 = time.perf_counter()
for _ in range(50):
    model.predict(frame, verbose=False)
print((time.perf_counter() - t0) / 50)
```

Ultralytics also has `yolo benchmark model=yolo26n.pt`. Use it to compare export formats, then repeat on your image size.

## Fixes that usually matter

1. **Load once.** Constructing `YOLO` or `easyocr.Reader` inside the loop is the bug.
2. **Right image size.** `imgsz=1280` is about four times the pixels of 640. Do not do it for a large object.
3. **Letterbox on the device path you will ship.** A Python resize of a 4K frame on CPU, every frame, hides the GPU.
4. **Batch independent images.** A live camera is batch 1. A folder of photos is not. Do not batch a live camera by waiting for 8 frames.
5. **Avoid host sync in the loop.** `tensor.item()`, `print`, and `.cpu()` on every box every frame serialize the GPU. Gather, then move once.
6. **FP16 or TensorRT** after the Python overhead is gone (`gas-cv-export-runtimes`).
7. **DataLoader workers** for training. `num_workers=0` on a large image set leaves the GPU idle. On Windows, too many workers plus no `if __name__` guard crashes the spawn.
8. **Decode cost.** JPEG decode of 12 megapixel phone photos will outrun a nano detector. Resize or decode to the training size once on disk if this is a batch job.

## Memory

This is the GPU memory procedure. Do not add a second skill.

- Validation that accumulates every mask on GPU will OOM. Move predictions to CPU per batch.
- `torch.inference_mode()` (or `no_grad`) on the serve path.
- Do not keep the annotated frame and the raw frame and the tensor for a whole video.
- Cut resolution or batch before you buy a bigger GPU. Record the peak with `torch.cuda.max_memory_allocated()` after a warmup step.
- Activation checkpointing belongs to a training run that already OOMs in the forward, and it trades memory for time. Do not turn it on in the same run as a new batch size.
- Pretraining parallelism is `gas-cv-fm-distributed-train`, not this list.

## What not to do

- Do not fuse random ops or write a custom CUDA kernel before the baseline says the kernel is the problem.
- Do not turn off NMS and call the model "faster" if the caller still needs unique boxes.
- Do not compare a desktop FPS number with a Jetson FPS number.

## Checklist

- [ ] Warmup excluded
- [ ] Capture, preprocess, and model timed separately
- [ ] Model constructed once
- [ ] No per-frame `.item()` on the hot path
- [ ] Image size matches the product
- [ ] The faster path re-checked with `gas-cv-metrics` if you changed export or `imgsz`
