---
name: gas-design-hcd-heuristic-review
description: Use for /gas-design-hcd-heuristic-review. Use when evaluating an interface quickly without users using Nielsen's ten usability heuristics, with multiple evaluators, severity ratings, and concrete fix recommendations.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Heuristic evaluation

## Nielsen's ten heuristics

1. Visibility of system status
2. Match between the system and the real world
3. User control and freedom
4. Consistency and standards
5. Error prevention
6. Recognition rather than recall
7. Flexibility and efficiency of use
8. Aesthetic and minimalist design
9. Help users recognize, diagnose, and recover from errors
10. Help and documentation

## Workflow

1. Define scope (flows, devices) and user profile.
2. Each evaluator reviews independently, at least two passes: overview, then element by element.
3. Log each issue: location, heuristic violated, description, severity, recommendation, screenshot.
4. Merge findings across evaluators (3 to 5 evaluators find many more issues than one).
5. Prioritize by severity and effort.

```text
| # | Screen | Heuristic | Issue | Severity | Fix |
| 1 | Checkout | 1 Status | No feedback after Pay click for 4 s | 3 | Show pending state in button, disable resubmit |
```

## Checklist

- [ ] Independent evaluators
- [ ] Each issue mapped to a heuristic with severity
- [ ] Concrete fixes proposed
- [ ] Followed by user testing for key flows

## Sources

- Nielsen Norman Group, 10 Usability Heuristics: https://www.nngroup.com/articles/ten-usability-heuristics/
- Nielsen Norman Group, How to Conduct a Heuristic Evaluation: https://www.nngroup.com/articles/how-to-conduct-a-heuristic-evaluation/
