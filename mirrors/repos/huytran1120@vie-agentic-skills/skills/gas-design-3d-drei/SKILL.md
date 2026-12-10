---
name: gas-design-3d-drei
description: Use for /gas-design-3d-drei. Use when speeding up R3F work with drei helpers: controls, environment lighting, GLTF loading, HTML overlays, text, shadows, bounds fitting, and performance monitors.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# drei: the R3F helper library

## Most useful helpers

| Need | Helper |
|---|---|
| Orbit or presentation controls | `OrbitControls`, `PresentationControls` |
| Image-based lighting | `Environment` (preset or HDR file) |
| Load models and textures | `useGLTF`, `useTexture` (with preload) |
| HTML labels in 3D | `Html` |
| Text | `Text` (SDF text) |
| Soft ground shadows cheaply | `ContactShadows`, `AccumulativeShadows` |
| Frame the model in view | `Bounds`, `Center` |
| Adapt quality to device | `PerformanceMonitor`, `AdaptiveDpr` |
| Loading progress | `useProgress` |

```tsx
import { OrbitControls, Environment, useGLTF, ContactShadows, Bounds } from '@react-three/drei';

function Shoe() {
  const { scene } = useGLTF('/models/shoe.glb');
  return <primitive object={scene} />;
}
useGLTF.preload('/models/shoe.glb');

<Canvas>
  <Environment preset="city" />
  <Bounds fit clip observe margin={1.2}><Shoe /></Bounds>
  <ContactShadows position={[0, -0.5, 0]} opacity={0.5} blur={2} />
  <OrbitControls makeDefault enablePan={false} />
</Canvas>
```

## Rules

- Prefer `gltfjsx` to turn a model into a typed component you can edit (`gas-design-3d-gltf-pipeline`).
- `Html` overlays are DOM; keep them few for performance.

## Checklist

- [ ] Environment lighting instead of many lights
- [ ] Models preloaded
- [ ] Bounds or Center frames the subject
- [ ] Adaptive quality on weak devices

## Sources

- drei docs: https://drei.docs.pmnd.rs/
- drei repository: https://github.com/pmndrs/drei
- gltfjsx: https://github.com/pmndrs/gltfjsx
