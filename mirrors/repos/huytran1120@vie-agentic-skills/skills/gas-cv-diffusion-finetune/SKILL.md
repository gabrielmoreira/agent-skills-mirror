---
name: gas-cv-diffusion-finetune
description: Use for /gas-cv-diffusion-finetune. Use when fine-tuning a diffusion model to synthesize training images for a vision dataset you have rights to.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Diffusion fine-tune for data

Synthetic images stay in train (`gas-cv-generative-aug`). This skill is how to fit the generator. Val stays real.

## Rights

Only images you may train on (`gas-cv-fm-data-sourcing`). Do not fine-tune on a private set to imitate it if the license forbids derivatives. Do not generate faces to grow a recognition gallery (`gas-cv-faces`).

## How

Pin `diffusers` and use the training example that matches the base model you named (LoRA is the usual first step, full fine-tune only if LoRA cannot hit the look). The script entry changes between releases. Run the example's `--help` from the installed package or the diffusers version you pinned. Do not copy a DreamBooth flag list from an old blog into a new major version.

Record the base checkpoint id, the LoRA rank, the image count, and the seed.

## Check

Generate a grid. Then train the downstream model with and without the synthetic mix (`gas-cv-ablations`). Keep the mix only if real-val mAP or F1 moves. If it drops, the generator is off-domain (`gas-cv-domain-shift`).

## Checklist

- [ ] License allows this training
- [ ] LoRA tried before a full fine-tune
- [ ] Real val did not include generated images
- [ ] Downstream metric, not just a pretty grid
