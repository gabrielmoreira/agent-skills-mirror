---
name: numerical-geometry
description: Numerical and computational geometry basics for robotics and graphics.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---
## Primitives

Distance, dot/cross in 2D/3D, projections, AABB and sphere tests, segment intersection, point-in-polygon, convex hull when needed.

## Numerics

- Prefer robust predicates or epsilons consistent with unit scale.
- Avoid cancelation in close points; rebase to local origins for large-world coordinates.
- Collision: broadphase (AABB/grid/hash) then narrowphase.

## Pair with

`graph-pathfinding` for nav meshes / grid occupancy built from geometry.
