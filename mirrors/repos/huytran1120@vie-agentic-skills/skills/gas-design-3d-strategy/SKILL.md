---
name: gas-design-3d-strategy
description: Use for /gas-design-3d-strategy. Use when someone wants a 3D or WebGL website and you need to decide whether 3D serves the goal, pick the stack (CSS 3D, model-viewer, Three.js, React Three Fiber, Spline-style embeds), and set a performance budget.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Should this be 3D, and with what?

## Decide the purpose first

| Purpose | Usually best |
|---|---|
| Show a product the user can rotate | `<model-viewer>` or a small R3F viewer (`gas-design-3d-product-viewer`) |
| Brand hero with depth and motion | R3F or Three.js scene with a strict budget |
| Scroll storytelling | Three.js or R3F with scroll-driven camera (`gas-design-3d-scroll-scenes`) |
| Subtle depth on cards | CSS 3D transforms, no WebGL |
| Data in 3D | Rarely better than 2D; prove it |

## Stack choice

- **React app already**: React Three Fiber plus drei (`gas-design-3d-r3f`).
- **No React or max control**: Three.js directly (`gas-design-3d-threejs-core`).
- **Just a model on a page**: `<model-viewer>` with AR support.

## Budget before building

```text
target devices: mid-range Android phone, 3-year-old laptop
frame rate:     60 fps desktop, 30+ fps mobile, no long tasks on scroll
download:       3D assets under ~2-5 MB compressed for the first view
fallback:       static image or video poster when WebGL fails or reduced motion
```

## Pitfalls

- 3D that hides the content or the call to action.
- Shipping a 40 MB model to phones.
- No fallback for WebGL failure, low power, or reduced motion (`gas-design-3d-accessibility`).

## Checklist

- [ ] Purpose stated and 3D justified
- [ ] Stack chosen by purpose and existing app
- [ ] Performance and download budget written
- [ ] Fallback planned

## Sources

- three.js docs: https://threejs.org/docs/
- React Three Fiber introduction: https://r3f.docs.pmnd.rs/getting-started/introduction
- model-viewer: https://modelviewer.dev/
