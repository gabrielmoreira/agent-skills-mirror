---
name: gas-cv-adapter-paddle
description: Use for /gas-cv-adapter-paddle. Use when the vision model runs in PaddlePaddle or Paddle Inference, not only PaddleOCR.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# PaddlePaddle adapter

OCR language models are `gas-cv-ocr-scripts`. Layout is `gas-cv-document-layout`. This skill is a detection or classification model exported to Paddle Inference.

```python
import paddle.inference as paddle_infer
config = paddle_infer.Config(model_file, params_file)
config.disable_gpu()
predictor = paddle_infer.create_predictor(config)
```

Enable GPU only with the Paddle build that matches the CUDA on the machine. A PyPI CPU wheel plus `enable_use_gpu` fails.

Input and output names come from `predictor.get_input_names()` and `get_output_names()`. Feed the tensor those names expect. Map outputs to `gas-cv-adapter-template`.

Do not route a Paddle detector through PyTorch to get a metric. Call this predictor from the eval script.

## Checklist

- [ ] CPU or GPU matches the installed Paddle build
- [ ] Tensor names queried, not guessed
- [ ] Same preprocess as the Paddle export
- [ ] Improve skills call the adapter
