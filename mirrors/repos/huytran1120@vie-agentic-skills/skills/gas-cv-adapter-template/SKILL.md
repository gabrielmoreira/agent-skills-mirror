---
name: gas-cv-adapter-template
description: Use for /gas-cv-adapter-template. Use when wrapping an in-house vision model so the improve skills can call one predict function.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Adapter template

`gas-cv-framework-map` says where each stack keeps its tensors. This skill is the function those skills should call so they do not import the framework.

```python
def predict(frame_bgr):
    """Return a list of dicts. Empty list if nothing fired.
    Each dict: xyxy (4 floats, pixels), score (float), class_id (int).
    Optional: mask uint8 HxW, track_id int.
    """
    raise NotImplementedError
```

Rules:

- One function, BGR in, because OpenCV frames are BGR. If the model wants RGB, convert inside the function.
- Coordinates are original-frame pixels after undoing letterbox.
- Class ids match the label file you name in a comment.
- No augmentation.
- The same function in val and in the service (`gas-cv-reproducibility`).

`gas-cv-error-analysis` and `gas-cv-calibration` should call `predict`, not a private tensor. Add a stack-specific adapter only when this template is implemented for that stack.

## Checklist

- [ ] BGR in, pixels out
- [ ] Letterbox undone
- [ ] Empty detections are an empty list
- [ ] Val and serve import the same function
