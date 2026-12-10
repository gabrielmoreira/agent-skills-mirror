---
name: gas-cv-export-runtimes
description: Use for /gas-cv-export-runtimes. Use when exporting a vision model to ONNX, TensorRT, OpenVINO, CoreML, or TFLite, or when quantizing a vision model for inference.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Export and inference runtimes

Export after the val metric is acceptable (`gas-cv-metrics`). An exported model can be slightly off. Re-measure.

## Order

1. ONNX, because the other runtimes can import it.
2. The runtime that matches the device: TensorRT on NVIDIA, OpenVINO on Intel, CoreML on Apple, TFLite or ONNX Runtime on a small CPU.
3. Quantize (FP16 or INT8) and measure again. INT8 without calibration data is a guess.

## Ultralytics export

The same `YOLO` object writes the file. Formats include `onnx`, `engine` (TensorRT), `openvino`, `coreml`, and `tflite`.

```python
from ultralytics import YOLO

model = YOLO("runs/detect/train/weights/best.pt")
model.export(format="onnx")  # writes best.onnx next to the weights
```

INT8 ONNX, when the installed version supports `quantize`:

```python
model.export(format="onnx", quantize=8, data="data.yaml")
```

YOLO26 one-to-one (NMS-free) export is `nms=False`. The default export keeps the one-to-many head. Match predict and export. Docs: https://docs.ultralytics.com/integrations/onnx and https://docs.ultralytics.com/modes/export

TensorRT engines are not portable across GPU architectures. Build `format="engine"` on the target GPU.

```bash
yolo export model=best.pt format=engine device=0
```

## ONNX Runtime

```bash
pip install onnxruntime          # CPU
pip install onnxruntime-gpu      # only if the CUDA build matches the machine
```

Do not install both into one environment.

```python
import onnxruntime as ort
sess = ort.InferenceSession("best.onnx", providers=["CPUExecutionProvider"])
print(sess.get_inputs()[0].name, sess.get_inputs()[0].shape)
```

Feed NCHW float RGB in the range the export used. Ultralytics ONNX usually includes its own letterbox preprocessing if you call `YOLO("best.onnx")`. If you call ONNX Runtime yourself, you must letterbox the same way. That is the usual reason "ONNX mAP collapsed".

## OpenVINO

```python
from openvino import Core
core = Core()
compiled = core.compile_model("model.xml", "CPU")  # or an .onnx path
```

`compile_model` device names are `CPU`, `GPU`, `NPU` when that plugin is installed. A missing device raises. List `core.available_devices`.

## CoreML and TFLite

Use Ultralytics `format="coreml"` or `format="tflite"` on the OS that toolchain expects (CoreML tools on macOS). Do not promise a CoreML file from a Linux CI image unless that image has the toolchain and you ran it. The iOS app is `gas-cv-coreml-app`. The Android app is `gas-cv-litert-android`.

## Quantization rules

- FP16 is the first speed step on GPU.
- INT8 needs images that look like production (`data.yaml` or a calibration folder).
- Compare val mAP of the original and the exported file before deleting the `.pt`.
- Dynamic batch and dynamic image size make some TensorRT and OpenVINO paths slower or illegal. Fix the size you serve (`imgsz`).

## Checklist

- [ ] Val metric recorded before export
- [ ] Same `imgsz` and NMS mode as serve
- [ ] Engine built on the target GPU if TensorRT
- [ ] Preprocess owned by one function if you bypass Ultralytics
- [ ] Exported metric measured, not assumed equal
