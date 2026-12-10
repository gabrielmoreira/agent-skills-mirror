---
name: gas-cv-videomae
description: Use for /gas-cv-videomae. Use when loading or fine-tuning a VideoMAE video transformer.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# VideoMAE

VideoMAE is a video transformer pretrained by masked tubelets. Use it as a clip encoder or a fine-tuned classifier. It does not emit boxes.

## Transformers

```python
from transformers import VideoMAEImageProcessor, VideoMAEForVideoClassification
model_id = "MCG-NJU/videomae-base-finetuned-kinetics"
processor = VideoMAEImageProcessor.from_pretrained(model_id)
model = VideoMAEForVideoClassification.from_pretrained(model_id)
```

If that id 404s, use the id on the hub card you actually downloaded. The base checkpoint without the kinetics head is `MCG-NJU/videomae-base`. A base checkpoint has no Kinetics label set. Do not read class names out of it.

The processor expects a list of frames, length equal to the model's `num_frames` (16 for the common base). Fewer frames is not a valid input. Repeat policy must be the one in the processor, not a silent pad you invented.

Fine-tune with the same frame count. Val clips follow `gas-cv-action-recognition` split rules.

## Checklist

- [ ] Checkpoint id is a classifier or you added a head
- [ ] Frame count matches `num_frames`
- [ ] Split by video
- [ ] Official repo only if you are training the mask objective, and you use its config
