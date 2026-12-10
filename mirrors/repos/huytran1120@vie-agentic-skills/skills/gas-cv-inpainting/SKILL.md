---
name: gas-cv-inpainting
description: Use for /gas-cv-inpainting. Use when filling a masked region of an image with a diffusion inpainter.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Inpainting

A mask says which pixels may change. The rest must stay.

## Convention

In Diffusers inpainting pipelines, white in the mask is the region to repaint and black is kept. Some annotation tools use the opposite. Read the docstring of the pipeline you loaded. A swapped mask inpaints the object and freezes the background, which looks like a bug in the model.

```python
from diffusers import AutoPipelineForInpainting
pipe = AutoPipelineForInpainting.from_pretrained(model_id)
image = pipe(prompt=prompt, image=rgb, mask_image=mask).images[0]
```

`model_id` comes from the card for an inpainting checkpoint, not from a standard text-to-image id. If the class errors, the installed diffusers wants the card's class name. Use that.

## Check

On a hold-out set, pixels outside the mask should match the input within a small tolerance. If they move, the paste-back step is missing: composite the network output only where the mask is white.

Do not inpaint people into a scene to fake a dataset of real persons. Do not remove a watermark you do not have the right to remove.

## Checklist

- [ ] Mask polarity checked against the pipeline
- [ ] Unmasked pixels compared to the original
- [ ] Inpainting checkpoint, not a plain text-to-image id
- [ ] Outputs used as train data only if `gas-cv-generative-aug` rules hold
