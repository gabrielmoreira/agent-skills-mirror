---
name: gas-design-3d-gltf-pipeline
description: Use for /gas-design-3d-gltf-pipeline. Use when preparing 3D models for the web: glTF/GLB export, mesh simplification, Draco or meshopt compression, KTX2 textures, gltf-transform, and gltfjsx components.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# The glTF asset pipeline

glTF is the Khronos standard for runtime 3D assets; GLB is its single-file binary form.

## Workflow

1. **Export** GLB from the DCC tool (Blender, etc.) with applied transforms, real-world scale (meters), and PBR materials.
2. **Inspect** size and draw calls: meshes, materials, texture resolutions.
3. **Optimize** with glTF Transform:

```bash
npx @gltf-transform/cli inspect model.glb
npx @gltf-transform/cli optimize model.glb model.opt.glb --texture-compress webp
```

   - Geometry: meshopt or Draco compression, weld, simplify where invisible.
   - Textures: resize to what the screen shows (often 1K or 2K), use KTX2 (Basis) for GPU-compressed textures, or WebP.
   - Merge materials and meshes where possible to reduce draw calls.
4. **Generate a component** for R3F: `npx gltfjsx model.opt.glb --transform --types`.
5. **Configure decoders** (Draco, meshopt, KTX2) in the loader, served from your origin.

## Rules

- Budget total compressed assets for the first view (`gas-design-3d-strategy`).
- Keep an uncompressed source in the repo or asset store; the optimized file is a build artifact.

## Checklist

- [ ] Real-world scale and applied transforms
- [ ] Geometry compressed
- [ ] Textures sized and compressed
- [ ] Decoders configured and self-hosted

## Sources

- Khronos glTF: https://www.khronos.org/gltf/
- glTF Transform: https://gltf-transform.dev/
- Khronos KTX: https://www.khronos.org/ktx/
- Draco: https://google.github.io/draco/
- meshoptimizer: https://meshoptimizer.org/
- gltfjsx: https://github.com/pmndrs/gltfjsx
