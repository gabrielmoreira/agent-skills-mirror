---
name: gas-cv-qat
description: Use for /gas-cv-qat. Use when training a vision model with quantization-aware training, as opposed to post-training quantization.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Quantization-aware training

Post-training quantization is `gas-cv-export-runtimes` (`quantize=8` on an Ultralytics export, or a calibration folder). QAT inserts fake quant during training so the weights adapt. Use QAT when PTQ misses the accuracy gate.

## PyTorch

The API depends on the torch version. Current docs live under `torch.ao.quantization` (FX) or `torchao` for the newer export path. Open the page for the version you import. A snippet from torch 1.8 `torch.quantization` may not exist.

What must be true regardless of API:

- A calibration or training set that looks like production.
- The same preprocess as deploy.
- A val metric before and after (`gas-cv-metrics`).
- Observers or fake-quant modules removed or converted before you claim the exported file is quantized.

Do not turn on QAT and a new augmentation in one run (`gas-cv-ablations`).

## Checklist

- [ ] PTQ was tried first, or you wrote why not
- [ ] Torch quantization API matches the installed version
- [ ] Val metric of the quantized model, not the fake-quant training loss
- [ ] Deploy file is the converted one
