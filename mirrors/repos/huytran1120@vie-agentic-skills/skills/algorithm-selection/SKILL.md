---
name: algorithm-selection
description: Pick algorithms from constraints: size, latency, memory, online vs batch, exact vs approximate.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---
## Decision checklist

1. **Input size and rate** (n, update frequency).
2. **Latency budget** (hard realtime vs best effort).
3. **Memory budget**.
4. **Exact vs approximate** (optimal path vs good-enough).
5. **Static vs dynamic** world (replanning needed?).
6. **Dimensionality** (1D search vs SE(2)/SE(3) motion).

## Quick map

| Need | Start with |
|---|---|
| Ordered data / lookup | `sorting-searching` |
| Shortest path on graph/grid | `graph-pathfinding` |
| Optimal combination / sequence | `dynamic-programming` |
| Noisy sensors → state | `state-estimation` |
| Parallel work / deadlines | `concurrency-scheduling` |
| Fast membership / memo | `hashing-caching` |
| Shapes / collisions | `numerical-geometry` |

Write the choice and the complexity you expect before coding.
