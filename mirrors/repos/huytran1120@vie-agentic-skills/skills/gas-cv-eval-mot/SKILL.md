---
name: gas-cv-eval-mot
description: Use for /gas-cv-eval-mot. Use when formatting tracker output for MOT17 or MOT20 and scoring it with TrackEval.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# MOT17 and MOT20

Detection mAP is not a tracking score. Use `gas-cv-tracking-metrics` for HOTA, MOTA, and IDF1. This card is the files.

## Result rows

MOT challenge text is comma-separated:

```text
frame,id,x,y,w,h,score,-1,-1,-1
```

`frame` is 1-based in the official files. `x,y,w,h` are pixels. One row per object per frame. Ids are integers stable across the sequence, not per frame.

## TrackEval

https://github.com/JonathonLuiten/TrackEval

```bash
python scripts/run_mot_challenge.py --BENCHMARK MOT17 --SPLIT_TO_EVAL train --TRACKERS_TO_EVAL mytracker
```

Flags move between commits. Run `--help` on the clone you have. The benchmark name must match the GT folder (`MOT17` or `MOT20`).

Public detection (the boxes supplied by the challenge) and private detection (your detector) are different tracks. Say which. Do not compare them as one number.

## Checklist

- [ ] 1-based frames
- [ ] Public vs private detection stated
- [ ] Tracker name matches the folder TrackEval reads
- [ ] Sequence ids do not reset every frame
