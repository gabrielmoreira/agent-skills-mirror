---
name: graph-pathfinding
description: Graph and motion pathfinding: BFS, Dijkstra, A*, D* Lite, RRT-family. Use for maps, grids, and planning.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---
## Discrete graphs / grids

| Algorithm | When |
|---|---|
| BFS | Unweighted shortest path |
| Dijkstra | Non-negative weighted edges |
| A* | Heuristic guidance (admissible for optimality) |
| Bidirectional search | Large uniform costs, known goal |
| D* Lite | Replanning when the graph changes |

Heuristic: Manhattan/Euclidean matching the move model. Never overestimate if you need optimality.

## Continuous / high-DOF

Sampling planners (RRT, RRT*, PRM) when the configuration space is continuous or high-dimensional. Optimize path length only after a feasible path exists.

## Robotics note

Pair with collision checks from `numerical-geometry` and with controller limits from robotics skills. A path that ignores dynamics is a geometric suggestion, not a trajectory until timed and limited.
