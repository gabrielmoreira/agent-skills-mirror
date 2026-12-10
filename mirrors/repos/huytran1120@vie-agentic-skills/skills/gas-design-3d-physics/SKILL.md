---
name: gas-design-3d-physics
description: Use for /gas-design-3d-physics. Use when adding physics to web 3D (product drops, playful interactions, configurators) with Rapier via react-three-rapier: rigid bodies, colliders, joints, and sleeping for performance.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Physics in web 3D

## Workflow

1. Decide if physics adds meaning (tactile hero, playful toy) or can be faked with springs (cheaper).
2. Add a physics world and bodies:

```tsx
import { Physics, RigidBody, CuboidCollider } from '@react-three/rapier';

<Physics gravity={[0, -9.81, 0]}>
  <RigidBody colliders="hull" restitution={0.3}>
    <Model />
  </RigidBody>
  <CuboidCollider position={[0, -1, 0]} args={[10, 0.5, 10]} />
</Physics>
```

3. Use simple colliders (cuboid, ball, hull) instead of trimesh for moving bodies.
4. Let bodies sleep when resting; limit body count on mobile.
5. Pause the simulation off screen or under reduced motion.

## Checklist

- [ ] Physics justified over springs
- [ ] Simple colliders on dynamic bodies
- [ ] Sleeping enabled, body count budgeted
- [ ] Paused off screen

## Sources

- Rapier docs: https://rapier.rs/docs/
- react-three-rapier: https://github.com/pmndrs/react-three-rapier
