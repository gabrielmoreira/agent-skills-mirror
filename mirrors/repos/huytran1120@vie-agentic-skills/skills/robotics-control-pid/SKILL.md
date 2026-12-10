---
name: robotics-control-pid
description: PID and cascaded control for robots. Use when tuning position, velocity, or heading loops.
category: engineering
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---
## Form

Classic parallel PID:

`u = Kp*e + Ki*∫e dt + Kd*de/dt`

With:

- Anti-windup on the integral term when saturated.
- Derivative on measurement (or filtered error) to reduce setpoint kicks.
- Output clamp to actuator limits.

## Cascade

Prefer inner velocity/current loops faster than outer position/pose loops. Tune inner first.

## Tuning order (practical)

1. Start with P only until responsive without oscillation.
2. Add D to damp overshoot.
3. Add I to remove steady-state error; keep Ki modest and anti-windup on.
4. Document sample time; retune if the rate changes.

## Pair with

`state-estimation` when feeding noisy sensors; do not differentiate raw encoder/IMU noise without filtering.
