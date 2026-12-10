---
name: gas-design-3d-product-viewer
description: Use for /gas-design-3d-product-viewer. Use when building an interactive 3D product viewer or configurator: model-viewer or R3F, variant switching, camera framing, hotspots, AR quick look, and poster images.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# 3D product viewer and configurator

## Option A: model-viewer (fastest path)

```html
<script type="module" src="https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js"></script>
<model-viewer src="/models/chair.glb" ios-src="/models/chair.usdz" poster="/img/chair.webp"
  alt="Lounge chair in walnut and green fabric" camera-controls ar shadow-intensity="1" loading="lazy">
  <button slot="hotspot-arm" data-position="0.3 0.5 0.1" data-normal="0 1 0">Solid walnut arm</button>
</model-viewer>
```

Pin the version you test, or self-host the script.

## Option B: R3F for custom configurators

1. Separate meshes by configurable part in the model (`gas-design-3d-gltf-pipeline`).
2. Variants: swap materials or use glTF `KHR_materials_variants`.
3. Frame with drei `Bounds`; limit orbit angles so the product never looks broken.
4. Keep configuration state in React and the URL so links share a configuration.

## UX rules

- Poster image first; load the model on interaction or when visible.
- Visible variant controls in HTML with names and prices.
- Show the selected option in text, not only in 3D.

## Checklist

- [ ] Poster and lazy load
- [ ] Alt text and HTML controls
- [ ] Variant state in URL
- [ ] AR path tested on iOS and Android if offered

## Sources

- model-viewer: https://modelviewer.dev/
- Khronos glTF: https://github.com/KhronosGroup/glTF
- drei docs: https://drei.docs.pmnd.rs/
