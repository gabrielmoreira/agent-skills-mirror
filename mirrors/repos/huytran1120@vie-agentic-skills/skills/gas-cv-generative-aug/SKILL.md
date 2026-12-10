---
name: gas-cv-generative-aug
description: Use for /gas-cv-generative-aug. Use when adding synthetic or generated images to an existing vision training set, and keeping them out of validation.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Generated images as training data

Synthetic pixels can fill a rare class. They are not a val set. Val and test stay real (`gas-cv-class-imbalance`).

## Rules

- Record the generator name, the checkpoint id, the prompt or the 3D scene file, and the seed.
- Boxes and masks on generated images are labels only if a process you trust drew them (a renderer that emits masks, or a human). A detector's boxes on a fake image are pseudo-labels (`gas-cv-fm-data-curation`), and they do not go in the gate set.
- Mix ratio is a factor you ablate (`gas-cv-ablations`). Start small. If real-val mAP falls, the synthetic mix is wrong, not "underfit".
- People: do not generate faces to enlarge a recognition gallery (`gas-cv-faces`). Do not generate images to imitate a private dataset you are not allowed to train on.

## Tooling

Pin `diffusers` and follow the model card for the checkpoint you are allowed to use. Pipeline class names move. `AutoPipelineForImage2Image` or the card's snippet is the call. If it errors, read that version. Do not keep a deprecated `from_pretrained` block that you have not run.

A 3D renderer you already have is often better than a diffusion model, because the mask is exact. Prefer it when the object is a CAD part.

## Domain gap

Run `gas-cv-domain-shift` thinking: source is synthetic, target is the real camera. If the real slice does not move, stop adding synthetic data.

## Done when

The data version lists the synthetic count separately, and the quoted metric is on real images only.
