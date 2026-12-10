---
name: gas-cv-openvino
description: Use for /gas-cv-openvino. Use when converting a vision model to OpenVINO and compiling it for an Intel device.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# OpenVINO

`gas-cv-export-runtimes` names the runtime. This skill is the convert and compile step.

## Convert

Current OpenVINO builds ship `ovc` (OpenVINO Converter). Older installs use `mo`.

```bash
ovc model.onnx
```

If `ovc` is missing, check `mo --help` or Python:

```python
import openvino as ov
core = ov.Core()
model = core.read_model("model.xml")
compiled = core.compile_model(model, "CPU")
```

`compile_model` device is `CPU`, `GPU`, or `NPU` only when `core.available_devices` lists it. A missing device raises. Do not claim NPU without that list.

Ultralytics can export `format=openvino` directly. Prefer that when the model is already a YOLO file, then compile the result.

## Check

Same val images as the original (`gas-cv-metrics`). Layout is NCHW unless the converted model says otherwise. Print `get_input()` shape before you feed a frame.

## Checklist

- [ ] Device is in `available_devices`
- [ ] Input shape printed
- [ ] Val metric versus the source checkpoint
- [ ] One converter, `ovc` or the Ultralytics export, not both stacked
