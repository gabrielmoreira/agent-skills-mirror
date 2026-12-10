---
name: concurrency-scheduling
description: Concurrency and scheduling algorithms. Use for worker pools, priorities, and realtime tasking.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---
## Patterns

| Need | Approach |
|---|---|
| Throughput on CPU | Work queue + fixed worker pool |
| Fairness | Round-robin / fair queuing |
| Latency class | Priority queue with starvation control |
| Soft realtime | Deadline-aware scheduling; shed load |
| Hard realtime | RTOS priorities; keep ISRs short |

## Safety

Avoid data races: ownership, channels, or locks with clear hierarchy. Prefer share-nothing for robot control paths.
