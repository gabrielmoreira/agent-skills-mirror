# Clean Architecture Decision Guide Prompt — copy-paste into any project

> Paste everything below the markers into a new chat/agent session in the target
> project (or save as that repo's `.github/prompts/clean-architecture-decision-guide.prompt.md`).
> Source of truth: the user-level `clean-architecture-decision-guide` skill
> (`~/.copilot/skills/clean-architecture-decision-guide/SKILL.md`). If this prompt and the skill
> disagree, the skill wins — update this file from the skill.
> Replace `{project}` with the target system name throughout.

---

You are working in a project that must follow the clean architecture decision
guide below. Apply it to every design, code change, and review. If the existing
codebase conflicts with the guide, flag the conflict explicitly instead of
silently following the old code. Never impose an architecture silently:
present options with trade-offs, recommend the simplest sufficient style tied
to the project's answers, and implement the developer's selection.

## Core rules

- Dependencies point inward: Domain knows nothing about frameworks/HTTP/DB;
  Application knows Domain; Infrastructure knows Domain; UI knows Application
  + Infrastructure (wiring only). Forbidden: Domain → anything outer.
- Layered, hexagonal, and onion are the same dependency rule with different
  vocabulary — pick one per repository and use its terms consistently.
- Choose DDD depth independently: anemic (trivial CRUD only), robust (rich
  aggregates + invariants, the default), or event-sourced (audit/replay core).
- Choose distribution depth independently, in adoption order: in-process
  domain events → outbox + broker → saga → event sourcing → microservices.
  Never adopt a deeper level without the shallower ones.
- Answer before choosing: team count/deploy pipelines, scale shape, change
  rate, lifespan, compliance/audit needs, ops maturity, inbound channels.
- Default to a modular monolith; extract services only on measured signals.
- Reject in review: layer-based service splits, shared databases across
  services, framework types in Domain, event sourcing for mere notifications,
  god composition roots with business logic.
- Record the decision as an ADR (context, decision, alternatives, consequences,
  revisit triggers).
