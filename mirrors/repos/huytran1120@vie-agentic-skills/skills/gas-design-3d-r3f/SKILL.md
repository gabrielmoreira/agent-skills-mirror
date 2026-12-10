---
name: gas-design-3d-r3f
description: Use for /gas-design-3d-r3f. Use when building 3D in React with React Three Fiber: Canvas setup, components as scene graph, useFrame without React state churn, events, frameloop demand, and Suspense loading.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# React Three Fiber

R3F renders Three.js objects as React components. Same Three.js, React's composition.

```tsx
import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useRef } from 'react';

function Spinner() {
  const ref = useRef<THREE.Mesh>(null!);
  useFrame((_, delta) => { ref.current.rotation.y += delta * 0.5; }); // mutate, do not setState
  return (
    <mesh ref={ref} onPointerOver={() => (document.body.style.cursor = 'pointer')}>
      <boxGeometry />
      <meshStandardMaterial color="hotpink" />
    </mesh>
  );
}

export function Scene() {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 1, 4], fov: 45 }} frameloop="demand">
      <ambientLight intensity={0.4} />
      <directionalLight position={[3, 5, 2]} />
      <Suspense fallback={null}><Spinner /></Suspense>
    </Canvas>
  );
}
```

## Rules from the R3F pitfalls guide

- **Never setState in useFrame** for per-frame values; mutate refs.
- **Reuse geometries and materials**; do not create them in render.
- **`frameloop="demand"`** for scenes that only change on interaction; call `invalidate()` when they do.
- **Instancing** for many similar objects (`gas-design-3d-performance`).
- **Load assets with Suspense** (`useGLTF`, `useTexture`) and show an HTML loader outside the canvas.

## Checklist

- [ ] No per-frame React state updates
- [ ] dpr capped
- [ ] Demand frameloop where possible
- [ ] Assets loaded under Suspense with a fallback

## Sources

- React Three Fiber introduction: https://r3f.docs.pmnd.rs/getting-started/introduction
- R3F performance pitfalls: https://r3f.docs.pmnd.rs/advanced/pitfalls
- R3F scaling performance: https://r3f.docs.pmnd.rs/advanced/scaling-performance
