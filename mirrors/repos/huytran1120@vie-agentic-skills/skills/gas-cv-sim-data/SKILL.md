---
name: gas-cv-sim-data
description: Use for /gas-cv-sim-data. Use when generating labeled training images in Isaac Sim, Unity Perception, or BlenderProc.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Simulator data

Synthetic photos from a renderer. Diffusion images are `gas-cv-generative-aug`. Val stays real.

## Tools

Use the exporter that version documents. Do not invent a Python call.

- NVIDIA Isaac Sim: the replicator or writer in that release's docs. Export labels in a format `gas-cv-dataset-formats` already accepts.
- Unity Perception: the perception package's captures (it writes its own JSON or a SOLO dataset). Convert with a script you check on 20 frames, not by assuming COCO.
- BlenderProc (`blenderproc`): the pipeline in its examples. Run the version you pinned.

The class names in the simulator must match `gas-cv-label-ontology`. A sim class called `car_01` and a real class called `vehicle` are not the same label until you write the map.

## Use

Domain randomization (light, texture, pose) is one experiment (`gas-cv-ablations`). Train on sim plus real only if real-val moves. Sim images never enter val. A perfect sim mAP is not the product metric (`gas-cv-domain-shift`). Judging the gap is `gas-cv-sim-to-real`.

## Checklist

- [ ] Exporter is the one in that version's docs
- [ ] Class map written
- [ ] Val is real
- [ ] A before/after on real val, if sim is added to train
