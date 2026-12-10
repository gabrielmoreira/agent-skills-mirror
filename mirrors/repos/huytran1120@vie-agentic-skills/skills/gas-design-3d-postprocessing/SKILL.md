---
name: gas-design-3d-postprocessing
description: Use for /gas-design-3d-postprocessing. Use when adding post-processing to web 3D (bloom, depth of field, SSAO, vignette, color grading, antialiasing) with the postprocessing library or react-postprocessing, within a frame budget.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Post-processing

## Workflow

1. Get lighting and materials right first; post-processing cannot fix a bad base.
2. Add one effect at a time and measure the frame time cost.
3. Prefer the merged-pass `postprocessing` library (and `@react-three/postprocessing` in R3F), which combines effects into fewer passes.

```tsx
import { EffectComposer, Bloom, Vignette, SMAA } from '@react-three/postprocessing';

<EffectComposer multisampling={0}>
  <SMAA />
  <Bloom intensity={0.6} luminanceThreshold={0.8} mipmapBlur />
  <Vignette darkness={0.4} />
</EffectComposer>
```

## Guidance

- **Bloom**: only for emissive or very bright parts; set a threshold.
- **Depth of field**: guides focus in hero shots; expensive.
- **SSAO**: adds contact depth; consider baked AO instead.
- **Color grading / LUT**: unify the look cheaply.
- **Antialiasing**: SMAA or FXAA when MSAA is off.

## Pitfalls

- Stacking five effects on mobile.
- Bloom everywhere, washing out the scene.

## Checklist

- [ ] Base render looks right without effects
- [ ] Each effect measured
- [ ] Mobile tier reduces or disables effects

## Sources

- postprocessing library: https://github.com/pmndrs/postprocessing
- react-postprocessing: https://github.com/pmndrs/react-postprocessing
