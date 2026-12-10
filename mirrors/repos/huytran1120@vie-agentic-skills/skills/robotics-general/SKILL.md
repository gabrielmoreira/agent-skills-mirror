---
name: robotics-general
description: General robotics architecture: sense-plan-act, safety, timing. Use for robot systems not tied to one board.
category: engineering
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---
## Sense → plan → act

1. **Sense:** sample sensors at a known rate; timestamp when possible.
2. **Estimate:** fuse noisy measurements (`state-estimation` in algorithms domain) before acting on raw noise.
3. **Plan:** choose a path or setpoint (`graph-pathfinding` when navigating).
4. **Act:** command actuators with rate limits and travel limits.
5. **Supervise:** watchdog, E-stop, and fail-safe (coast / brake / hold) on fault.

## Control loop

- Fixed period when possible (timer interrupt or RTOS / Linux deadline).
- Separate fast inner loop (current/velocity) from slower outer loop (position / pose).
- Log faults; do not spin forever on a stuck sensor.

## Interfaces

Document every pin, bus address, voltage domain, and connector. Prefer one bus family per harness unless the product requires mixed buses.
