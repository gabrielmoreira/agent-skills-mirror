---
name: gas-design-hcd-ux-metrics
description: Use for /gas-design-hcd-ux-metrics. Use when measuring user experience: task success, time on task, error rate, SUS questionnaires, Google's HEART framework with goals, signals, and metrics, and pairing numbers with qualitative insight.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Measuring UX

## Behavioral metrics

- **Task success rate**: percent completing a task.
- **Time on task**: median time for successful attempts.
- **Error rate**: errors per task.
- **Funnel conversion** per step in analytics.

## Attitudinal metrics

- **SUS** (System Usability Scale): 10 items, 0 to 100 score; about 68 is often cited as average.
- **SEQ** (Single Ease Question) after each task.

## HEART (Google)

| Dimension | Example metric |
|---|---|
| Happiness | SUS, satisfaction survey |
| Engagement | Weekly active use of key feature |
| Adoption | New users using feature in first week |
| Retention | Users active again after 30 days |
| Task success | Completion rate, time, errors |

Use the Goals, Signals, Metrics process: state the goal, find signals of it, then pick metrics.

## Workflow

1. Pick 2 or 3 metrics tied to the design goal.
2. Baseline before the change.
3. Measure after, with enough sample to see the difference.
4. Pair with qualitative findings to explain why.

## Checklist

- [ ] Goals, signals, metrics written
- [ ] Baseline captured
- [ ] Post-change measurement with adequate sample
- [ ] Qualitative explanation attached

## Sources

- MeasuringU, System Usability Scale: https://measuringu.com/sus/
- Google Research, Measuring the User Experience on a Large Scale (HEART): https://research.google/pubs/measuring-the-user-experience-on-a-large-scale-user-centered-metrics-for-web-applications/
