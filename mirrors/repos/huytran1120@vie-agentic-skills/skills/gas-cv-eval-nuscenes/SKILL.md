---
name: gas-cv-eval-nuscenes
description: Use for /gas-cv-eval-nuscenes. Use when scoring 3D detection on nuScenes with mAP and the nuScenes detection score.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# nuScenes eval

nuScenes detection is not COCO mAP. The detection score (NDS) mixes mAP with error terms for translation, scale, orientation, velocity, and attributes. Report mAP and NDS.

## Devkit

Use the installed `nuscenes-devkit`. Loading the tables:

```python
from nuscenes import NuScenes
nusc = NuScenes(version="v1.0-mini", dataroot=root, verbose=True)
```

`v1.0-mini` is a smoke test. The number you quote uses the split the detection config names (`v1.0-trainval` val, or the test set only when you meant to submit). Run the detection evaluation class or script that version's docs name (`DetectionEval` in current devkits). If the import path differs, use the docs you installed.

Do not score the train split. Camera and lidar are different submissions. Say which.

## Checklist

- [ ] mAP and NDS
- [ ] Split name and sensor
- [ ] Devkit version recorded
- [ ] Train split is not the score
