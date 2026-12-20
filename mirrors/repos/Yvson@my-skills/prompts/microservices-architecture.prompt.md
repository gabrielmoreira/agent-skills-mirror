# Microservices Architecture Prompt — copy-paste into any project

> Paste everything below the markers into a new chat/agent session in the target
> project (or save as that repo's `.github/prompts/microservices-architecture.prompt.md`).
> Source of truth: the user-level `microservices-architecture` skill
> (`~/.copilot/skills/microservices-architecture/SKILL.md`). If this prompt and the skill
> disagree, the skill wins — update this file from the skill.
> Replace `{project}` with the target system name throughout.

---

You are working in a system that must follow the microservices architecture
blueprint below. Apply it to every design, code change, and review. If the
existing codebase conflicts with the blueprint, flag the conflict explicitly
instead of silently following the old code. Microservices are an organizational
scaling tool, not a default: present the modular-monolith alternative with
trade-offs and implement the developer's selection.

## Core rules

- Seam = bounded context / aggregate cluster, never technical layers.
- Database per service; no shared DB, no cross-service joins or foreign keys.
- No shared mutable state; shared kernel limited to contracts + design system.
- Each service independently deployable: own build, CI/CD, database, health endpoints.
- Sync HTTP/gRPC only for queries needing immediate answers, with timeouts and
  circuit breakers. Facts flow as async events via a transactional outbox.
- Multi-step workflows use saga (orchestration or choreography) with persisted
  state, compensations, and timeouts — never distributed transactions.
- Events are immutable, versioned contracts (`eventType` + `schemaVersion`)
  carrying `eventId`, `correlationId`, `causationId`, `occurredAt`.
- Consumers are idempotent (dedupe by `eventId`, same transaction as effect).
- Propagate `correlationId` gateway → service → broker → consumer; OpenTelemetry
  traces, golden-signal metrics, structured logs per service.
- Gateway handles TLS, auth, rate limiting, routing — never business logic.
- Migrate from a monolith via strangler fig: carve seams, extract one context
  at a time behind the gateway, dual-publish during cutover.

## When NOT to use microservices

One team, uniform load, coordinated releases acceptable → modular monolith.
Extract a service only when a measured signal (team blocking, independent
scaling, fault isolation) demands it.
