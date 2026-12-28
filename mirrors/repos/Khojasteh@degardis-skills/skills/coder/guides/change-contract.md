---
title: Change contract
applicability:
- When the request and the specifications the project keeps do not settle every acceptance criterion a change needs
x-claim-provenance:
- claim: Requirements engineering includes functional, nonfunctional, quality-of-service, conflict, analysis, and traceability concerns.
  source: https://www.computer.org/education/bodies-of-knowledge/software-engineering/topics
---

Separate requirements, constraints, allowances, assumptions, preferences, and non-goals, and name adjacent capabilities a reader could reasonably mistake as included.

Each acceptance criterion states the trigger or starting condition, action, observable result, observation point, the evidence capable of settling it, and the independent source of both the expected value and the cases it covers. Keep the source or authority for each criterion traceable through the work so a later design or verification choice cannot silently replace it. Where requirements conflict over what the change must do, preserve the conflict and obtain the owning decision rather than choosing the easiest interpretation: evidence can settle what the current contract is, but not which requirement the change serves.

Cover success, meaningful boundaries, failures, side effects, permissions, persistence, concurrency, compatibility, cleanup, and operational outcomes when applicable. Also surface quality attributes the requester, product, users, standards, or project evidence makes contractual: performance and capacity, availability and recovery, security and privacy, accessibility and usability, localization or internationalization, portability, observability, or another named quality. These are prompts, not universal requirements; include one only when an authority or affected consumer makes it part of the outcome.
