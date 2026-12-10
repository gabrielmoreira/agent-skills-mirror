---
name: gas-cv-nerf-gaussian
description: Use for /gas-cv-nerf-gaussian. Use when reconstructing a scene as NeRF or 3D Gaussian splatting from posed images.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# NeRF and Gaussian splatting

Images need poses first. `gas-cv-multiview` (COLMAP) or `gas-cv-slam` produces them. A folder of photos with no poses is not a NeRF dataset.

## nerfstudio

Pin `nerfstudio`. The CLI names in current releases:

```bash
ns-process-data images --data images/ --output-dir data/scene
ns-train nerfacto --data data/scene
ns-train splatfacto --data data/scene
```

`nerfacto` is the NeRF method. `splatfacto` is Gaussian splatting. If a subcommand is missing, run `ns-train --help` on the installed version and use the method name it lists. Do not invent `ns-train gaussian`.

The official Inria Gaussian splatting repo (https://github.com/graphdeco-inria/gaussian-splatting) trains with `python train.py -s <colmap dataset>` after its own dependency install. That path is separate from nerfstudio. Pick one.

## Accept

- Hold out a few views. Report PSNR or a visual compare on those views, not on the training cameras.
- A floaty surface on the held-out view is under-constrained geometry. More random photos of the same side will not fix the back of the object.
- COLMAP must have registered the images you train on. Drop unregistered images.

These models are for novel views of a static scene. People walking through the capture belong in a mask (`gas-cv-background-matting` or a person segmenter), or they bake into the scene.

## Checklist

- [ ] Poses exist and the registration count is recorded
- [ ] One trainer, nerfstudio or the Inria repo
- [ ] Held-out views scored
- [ ] Dynamic objects masked or accepted as artifacts
