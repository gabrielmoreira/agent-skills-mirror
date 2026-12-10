---
name: gas-cv-frontier-design
description: Use for /gas-cv-frontier-design. Use when writing the design doc for an in-house frontier vision or vision-language model before a cluster job.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Frontier design review

Do this before `gas-cv-fm-distributed-train`. The reading list is `FRONTIER-RESEARCH.md`. Each heading is a decision, not a literature summary.

## Decisions the doc must answer

1. **Objective.** One of MAE or DINO (`gas-cv-fm-pretraining`), sigmoid contrastive (`gas-cv-siglip`), latent prediction (`gas-cv-jepa`), or a captioning decoder (`gas-cv-vlm-design`). Not two in the first run.
2. **Data.** Pool, filter (`gas-cv-data-filtering`), license (`gas-cv-license`), and the frozen val list.
3. **Shape.** Patch grid (`gas-cv-fm-patch`) or native aspect (`gas-cv-native-resolution`). Square resize is a choice you write down.
4. **Readout.** Final token, a map, or an intermediate layer (`gas-cv-layer-align`). Registers if the map is the product (`gas-cv-vit-registers`).
5. **Language.** If there is an LLM, name the connector and whether a teacher VLM wrote the instructions (`gas-cv-vlm-design`).
6. **Eval.** The suite, the contamination check (`gas-cv-frontier-eval`), and the gate (`gas-cv-fm-evaluation`).
7. **Compute.** GPU-hour cap (`gas-cv-fm-architecture`). The first run is a proxy (`gas-cv-fm-scaling`).

ViT-22B's lesson (Dehghani et al., 2023, https://arxiv.org/abs/2302.05442) is that a large dense model needs a sharding plan and a stability check (`gas-cv-fm-stability`) before the width is increased.

## Checklist

- [ ] Seven decisions are written
- [ ] One objective for the first run
- [ ] Val images are listed and not in the train pool
- [ ] The proxy and the cap exist before the full job
