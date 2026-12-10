---
name: raspberry-pi
description: Raspberry Pi robotics: GPIO, cameras, HATs, Python/C on Linux. Use for Pi 3/4/5 and Zero class boards.
category: engineering
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---
## Platform

- Prefer Raspberry Pi OS unless the project already pinned another image.
- Use udev / groups for serial and GPIO permissions; do not run everything as root without reason.
- Prefer modern GPIO libraries the project already uses (`gpiozero`, `lgpio`, pigpio, or CircuitPython Blinka). Match the existing stack.

## Buses and HATs

- Enable I2C/SPI/UART in `raspi-config` (or equivalent) when needed.
- Watch HAT EEPROM overlays and pin conflicts.
- Camera: use the stack the OS version documents (libcamera on current Pi OS).

## Real-time limits

Linux on Pi is soft real-time. For hard motor loops under a few milliseconds, prefer a microcontroller co-processor (Arduino / Pico / Feather) and use the Pi for vision, planning, and UI.

## Safety

Same as general robotics: E-stop path, current limits, and never drive motors from GPIO alone.
