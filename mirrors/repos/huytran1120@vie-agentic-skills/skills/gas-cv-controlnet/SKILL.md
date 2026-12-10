---
name: gas-cv-controlnet
description: Use for /gas-cv-controlnet. Use when conditioning a diffusion model on a control image such as edges, depth, or a pose map.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# ControlNet

The control image and the ControlNet weights must be the same condition. A depth ControlNet will not follow a Canny edge.

## Classic load

Pin `diffusers`. This pair is the documented SD 1.5 Canny setup. Newer bases need their own ControlNet. If `from_pretrained` 404s, use the id on the model card instead of editing the architecture.

```python
from diffusers import ControlNetModel, StableDiffusionControlNetPipeline
controlnet = ControlNetModel.from_pretrained("lllyasviel/sd-controlnet-canny")
pipe = StableDiffusionControlNetPipeline.from_pretrained(
    "runwayml/stable-diffusion-v1-5", controlnet=controlnet
)
```

The conditioning tensor is the Canny image, same spatial size as the pipeline expects. A pose ControlNet wants the pose image that checkpoint was trained on, usually an OpenPose-style drawing (`gas-cv-pose` is a skeleton, not automatically that drawing).

## Use in a dataset

Generated images are train-only (`gas-cv-generative-aug`). The control source (an edge from a real photo you may use) is not a label unless you also have boxes or masks from a trusted process.

## Checklist

- [ ] Control type matches the checkpoint
- [ ] Base model and ControlNet are a known pair
- [ ] Output size matches the control size the pipeline resizes
- [ ] Real val is untouched
