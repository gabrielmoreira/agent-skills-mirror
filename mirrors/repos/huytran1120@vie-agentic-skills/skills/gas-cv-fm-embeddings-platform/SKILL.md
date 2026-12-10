---
name: gas-cv-fm-embeddings-platform
description: Use for /gas-cv-fm-embeddings-platform. Use when serving an in-house vision encoder as an embeddings platform, including an embeddings API, batch inference, and export of the encoder.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Embeddings platform

This serves vectors. Task JSON (boxes, masks, text) stays in `gas-cv-model-serving`. File formats stay in `gas-cv-export-runtimes`.

## Contract

Every response includes:

- `model_id` (registry id, not a filename on one machine)
- `dim`
- `normalized` (`true` if you L2-normalized for cosine)
- the vector

A client that mixes two `model_id`s in one index will retrieve nonsense. Reject a query whose `model_id` does not match the index, or keep one index per id.

```python
import torch
import torch.nn.functional as F

@torch.inference_mode()
def embed(encoder, batch):
    feats = encoder(batch)  # the named tensor from family.yaml
    if feats.ndim == 3:
        feats = feats[:, 0]  # class token, only if family.yaml says so
    return F.normalize(feats, dim=-1)
```

If the family does not use a class token, do not take `[:, 0]`. Read `configs/family.yaml`.

Load the encoder once at process start. The HTTP limits, health route, and "do not log raw images" rules are the same as `gas-cv-model-serving`.

## Batch job

A backfill is not a request loop.

- Read a shard manifest (`gas-cv-fm-data-shards`).
- `DataLoader`, `inference_mode`, no optimizer.
- Write parquet or a vector store the project already runs: key, `model_id`, vector.
- Resume by key. A rerun must not duplicate.
- Record images/sec. If the job is slower than a single `gas-cv-performance` baseline, fix the loader before you add GPUs.

## Export

Export the encoder only, not the training decoder (MAE's decoder is not the feature tower).

```python
torch.onnx.export(encoder, example, "encoder.onnx", dynamo=False)
```

`dynamo` and the dynamic-axes arguments depend on the installed PyTorch. If `torch.onnx.export` warns that the signature moved, follow that version's ONNX doc. Then validate numerically: max abs diff between PyTorch and ONNX Runtime on 32 images from val, under a tolerance you write down (1e-3 is a typical fp32 starting check, not a pass for int8). Integer and FP16 exports use `gas-cv-export-runtimes` and get a new `model_id`.

## Checklist

- [ ] `model_id` and `dim` on every response
- [ ] Class token only if the family says so
- [ ] One index per model id
- [ ] Encoder loaded once
- [ ] Batch job is resumable
- [ ] ONNX matches PyTorch on a val sample, or it is not served
