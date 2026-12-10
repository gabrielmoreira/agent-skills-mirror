---
name: robotics-sensors-buses
description: Robot sensors on GPIO, I2C, SPI, UART. Use for IMU, encoders, ToF, cameras-as-sensors, and bus bring-up.
category: engineering
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---
## Bring-up

1. Confirm voltage and logic level.
2. Wire ground first, then power, then signal.
3. I2C: scan addresses; fix pull-ups and address conflicts.
4. SPI: confirm mode (CPOL/CPHA), CS polarity, and max clock.
5. UART: baud, 8N1 unless specified; crossed TX/RX.
6. Read a static known value before using the sensor in motion.

## Common classes

| Class | Notes |
|---|---|
| IMU | Calibrate bias; fuse with `state-estimation` |
| Encoder | Debounce / hardware counting; watch overflow |
| Distance (ToF/ultrasonic) | Mind min range and outdoor IR noise |
| Camera | Treat as heavy sensor; often on Pi / Jetson host |

## Rate

Sample at a rate the control loop needs; do not poll far faster than the filter or actuator can use.
