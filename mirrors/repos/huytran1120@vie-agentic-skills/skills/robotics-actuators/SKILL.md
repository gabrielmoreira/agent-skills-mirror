---
name: robotics-actuators
description: Servos, DC motors, steppers, ESCs. Use when commanding motion hardware safely.
category: engineering
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---
## Rules

- Always use an appropriate driver between MCU/Pi and the motor.
- Share grounds; size the supply for stall current, not free-run current alone.
- Soft-start or rate-limit large setpoint jumps.
- Define endstops or software travel limits before closed-loop free motion.

## Types

| Type | Command | Watch |
|---|---|---|
| Hobby servo | PWM pulse width | Torque / supply sag |
| DC + H-bridge | PWM + direction | Current limit, shoot-through |
| Stepper | Step/dir or library | Missed steps under load |
| ESC / brushless | Protocol the ESC expects | Arming sequence |

## Test

Open-loop crawl first. Then closed loop with tiny gains. Keep an E-stop path.
