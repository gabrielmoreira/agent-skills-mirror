---
name: gas-design-ix-response-time
description: Use for /gas-design-ix-response-time. Use when deciding how fast UI must respond and which feedback to show: the 0.1, 1, and 10 second limits, the Doherty threshold, INP budgets, and progress indicators.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Response time and perceived speed

## Limits (Nielsen, based on Miller and Card et al.)

| Delay | Perception | Design |
|---|---|---|
| Under 0.1 s | Instant | No indicator needed; direct feedback (pressed state) |
| 0.1 to 1 s | Noticed but flow kept | Subtle cue; no spinner flash |
| 1 to 10 s | Attention at risk | Spinner or skeleton; disable repeated submit |
| Over 10 s | Users leave the task | Determinate progress, time estimate, allow background or cancel |

## Web metrics

- **INP** (Interaction to Next Paint): aim for 200 ms or less at the 75th percentile.
- **Doherty threshold**: productivity rises when the system responds within about 400 ms.

## Workflow

1. Measure the real delay of each key interaction.
2. Pick feedback by the table.
3. Avoid flashing spinners: delay showing a loader by about 300 ms, then keep it visible at least about 500 ms.
4. Use optimistic UI when success is likely (`gas-design-ix-optimistic-ui`) and skeletons for content loads (`gas-design-ix-skeletons`).
5. Fix long tasks on the main thread (`gas-design-react-performance`).

## Checklist

- [ ] Each key interaction timed
- [ ] Feedback matches the delay band
- [ ] No spinner flicker
- [ ] INP within budget

## Sources

- Nielsen Norman Group, Response Times: The 3 Important Limits: https://www.nngroup.com/articles/response-times-3-important-limits/
- Laws of UX, Doherty Threshold: https://lawsofux.com/doherty-threshold/
- web.dev, INP: https://web.dev/articles/inp
- Nielsen Norman Group, Progress Indicators: https://www.nngroup.com/articles/progress-indicators/
