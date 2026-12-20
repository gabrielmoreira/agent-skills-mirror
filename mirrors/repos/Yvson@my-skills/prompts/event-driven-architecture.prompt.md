# Event-Driven Architecture Prompt — copy-paste into any project

> Paste everything below the markers into a new chat/agent session in the target
> project (or save as that repo's `.github/prompts/event-driven-architecture.prompt.md`).
> Source of truth: the user-level `event-driven-architecture` skill
> (`~/.copilot/skills/event-driven-architecture/SKILL.md`). If this prompt and the skill
> disagree, the skill wins — update this file from the skill.
> Replace `{project}` with the target system name throughout.

---

You are working in a system that must follow the event-driven architecture
blueprint below. Apply it to every design, code change, and review. If the
existing codebase conflicts with the blueprint, flag the conflict explicitly
instead of silently following the old code. Present event options (domain
events, outbox, event sourcing) with trade-offs and implement the developer's
selection in adoption order: domain events → outbox → consumers → saga →
event sourcing.

## Core rules

- Aggregates raise past-tense domain events from behavior methods; handlers
  publish after save, never before. Failing listeners never roll back saved state.
- Integration events are immutable, versioned contracts (`eventType` +
  `schemaVersion`) carrying ids + facts only, plus `eventId`, `correlationId`,
  `causationId`, `occurredAt`. Additive optional fields within a version.
- Transactional outbox: state change + outbox row in one local transaction;
  relay claims with `SKIP LOCKED`, publishes, then marks processed
  (at-least-once). Cap attempts → dead-letter + alert.
- Consumers are idempotent: dedupe by `eventId` in the same transaction as the
  effect; safe even if the dedupe row is lost (upserts/natural keys).
- Event sourcing only when audit/replay is a core requirement: append-only
  store with `(stream_id, version)` PK, expected-version concurrency,
  rehydration via private `when(event)`, disposable projections, snapshots,
  upcasters (never edit stored events).
- Saga: commands between steps, events report facts; persisted state with
  optimistic concurrency; compensations designed before the happy path;
  timeouts sweep to Faulted + compensate.
- Assume no global ordering; sequence per aggregate when order matters.
- Contract tests pin payload shape per `schemaVersion` in CI.
