---
name: gas-design-3d-lighting-pbr
description: Use for /gas-design-3d-lighting-pbr. Use when a 3D scene looks flat or fake and you need physically based materials, image-based lighting, three-point lighting, shadows, and tone mapping set up correctly.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Lighting and PBR materials

## Physically based materials

`MeshStandardMaterial` and `MeshPhysicalMaterial` follow the metallic-roughness model:

- **Base color**: albedo, sRGB texture, no baked lighting.
- **Metalness**: 0 for non-metals, 1 for metals, rarely in between.
- **Roughness**: the main lever for realism; real surfaces are rarely 0 or 1.
- **Normal map**: surface detail without geometry.
- Physical extras: clearcoat (car paint), transmission (glass), sheen (fabric), iridescence.

## Lighting recipe

1. **Image-based lighting** first: an HDR environment gives realistic reflections and ambient light.
2. **One key light** (directional) for shape and shadows.
3. **Fill and rim** lights sparingly, or let the environment do it.
4. **Shadows**: enable only on the key light; tune shadow camera bounds tightly; or use baked or contact shadows.
5. **Tone mapping** (ACES Filmic or AgX) and exposure to compress HDR to the screen.

## Pitfalls

- Pure white backgrounds with no environment, so metals look black.
- Roughness 0 everywhere ("plastic").
- Dozens of real-time lights.

## Checklist

- [ ] HDR environment set
- [ ] Metalness and roughness from reference
- [ ] One shadow-casting light with tight bounds
- [ ] Tone mapping and exposure tuned

## Sources

- LearnOpenGL, PBR Theory: https://learnopengl.com/PBR/Theory
- Filament, Physically Based Rendering: https://google.github.io/filament/Filament.html
- three.js docs: https://threejs.org/docs/
