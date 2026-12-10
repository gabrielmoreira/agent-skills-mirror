---
name: gas-cv-multiview
description: Use for /gas-cv-multiview. Use when reconstructing a sparse point cloud or camera poses from an unordered image set with COLMAP.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Multi-view reconstruction

COLMAP is the usual open pipeline. Install their binary and read `colmap -h` for the version on the machine. Docs: https://colmap.github.io/cli.html

The stable three-step path:

```bash
colmap feature_extractor --database_path database.db --image_path images
colmap exhaustive_matcher --database_path database.db
mkdir -p sparse
colmap mapper --database_path database.db --image_path images --output_path sparse
```

Exhaustive matching is for a small set. A large set needs a vocabulary-tree or sequential matcher. Use the command their `colmap -h` lists. Do not invent a flag.

## Before you run

- Images overlap. A turntable needs neighboring views, not two opposite shots.
- One physical scale is not in the reconstruction unless you set a known distance. Poses are up to a similarity. Measure a scale bar or a calibration target (`gas-cv-opencv`) before you quote metres.
- `sparse/0` is the model folder COLMAP writes when the mapper succeeds. Empty `sparse/` means registration failed. Read the log. Adding more random features does not fix a folder of duplicates.

Export a dense cloud only after the sparse model registers the cameras you care about. Dense stereo is optional and slow. Open3D reads the exported PLY (`gas-cv-depth-pointcloud`).

## Done when

The note says how many images registered, the scale source (or "unscaled"), and the path to `sparse/0`.
