---
name: gas-design-3d-performance
description: Use for /gas-design-3d-performance. Use when a WebGL or R3F scene drops frames or drains battery: measure draw calls and frame time, then fix with instancing, merging, LOD, texture budgets, demand rendering, and adaptive quality.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# 3D performance

## Measure

- Frame time with a stats panel (stats.js or drei's `Perf`/`Stats`).
- `renderer.info` for draw calls, triangles, textures, programs.
- Chrome Performance panel for main-thread time; a real mid-range phone for truth.

## Fixes, biggest first

1. **Draw calls**: instancing (`InstancedMesh`, drei `Instances`) for repeated objects; merge static geometry; share materials.
2. **Pixels**: cap DPR, use adaptive DPR, avoid full-screen transparent layers and heavy post-processing.
3. **Textures**: right-size and compress (KTX2), limit unique textures (`gas-design-3d-gltf-pipeline`).
4. **Geometry**: LOD and simplification for distant objects.
5. **Shadows**: one light, tight frustum, lower map size, or baked shadows.
6. **Rendering frequency**: demand rendering, pause off screen.
7. **Main thread**: avoid allocations in the frame loop; move heavy work to workers.

```tsx
<Instances limit={1000}>
  <sphereGeometry args={[0.1, 16, 16]} />
  <meshStandardMaterial />
  {points.map((p, i) => <Instance key={i} position={p} />)}
</Instances>
```

## Checklist

- [ ] Baseline frame time and draw calls recorded
- [ ] Repeated objects instanced
- [ ] DPR adaptive on weak devices
- [ ] No allocations per frame
- [ ] Verified on a mid-range phone

## Sources

- three.js manual, Optimize Lots of Objects: https://threejs.org/manual/#en/optimize-lots-of-objects
- R3F scaling performance: https://r3f.docs.pmnd.rs/advanced/scaling-performance
- stats.js: https://github.com/mrdoob/stats.js
