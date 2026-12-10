---
name: gas-cv-background-matting
description: Use for /gas-cv-background-matting. Use when replacing or removing the background behind a person or object with an alpha matte.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Background replacement

You need an alpha matte, then a composite. The offset outline is `gas-cv-silhouette-outline`, not this skill.

## Matte

- Hair and motion: Robust Video Matting, same recurrent `rec` state as in `gas-cv-silhouette-outline`. Reset `rec` on a cut.
- A hard person mask is enough for a graphic cutout: YOLO-seg or MediaPipe selfie, thresholded. Hair will look cut off. Say so.
- MODNet and similar portrait mattes are single-image. Do not expect temporal stability without the smoothing in the silhouette skill.

Composite:

```python
rgb = person * alpha[..., None] + background * (1.0 - alpha[..., None])
```

`alpha` is float in `[0, 1]`. A uint8 mask used as a float without dividing by 255 blows out the frame.

## Limits

Do not composite a person into a place to fake evidence or a dataset of real appearances. Spill (green fringe) means the alpha is soft in the wrong place. Erode the matte a pixel or two and look again before you add a color filter.

## Checklist

- [ ] Alpha is 0 to 1
- [ ] Recurrent state resets on cuts
- [ ] Hair quality matches the matte you chose
- [ ] Background image is one you may use
