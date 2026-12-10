---
name: gas-cv-adapter-onnx
description: Use for /gas-cv-adapter-onnx. Use when the only artifact is an ONNX file and the improve skills still need detections or logits.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# ONNX-only adapter

There is no PyTorch checkpoint. `gas-cv-export-runtimes` built the file. This skill runs it.

```python
import onnxruntime as ort
sess = ort.InferenceSession(path, providers=["CPUExecutionProvider"])
inp = sess.get_inputs()[0]
print(inp.name, inp.shape, inp.type)
out = sess.run(None, {inp.name: batch})
```

Install `onnxruntime` or `onnxruntime-gpu`, not both. The input name is `inp.name`, not `"images"`, unless that is what `get_inputs()` printed.

Letterbox and normalization are not inside a raw ONNX file unless you exported them. Copy them from the export script into the adapter. A wrong scale looks like a dead model.

Map `out` to the template in `gas-cv-adapter-template`. If the graph is logits only, argmax is classification. If it is YOLO raw heads, use the decode that export documented. Do not attach Ultralytics NMS in Python unless that is how you exported (`nms` inside the graph or outside).

## Checklist

- [ ] Input name and shape printed
- [ ] Preprocess copied from the exporter
- [ ] One execution provider stack
- [ ] Decode matches the export
