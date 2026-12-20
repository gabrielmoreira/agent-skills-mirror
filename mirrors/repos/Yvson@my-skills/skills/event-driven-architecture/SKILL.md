---
name: event-driven-architecture
description: Generic event-driven architecture blueprint — domain events vs integration events, transactional outbox, message broker patterns, idempotent consumers and dedupe, event sourcing with projections and upcasters, saga/process-manager orchestration vs choreography, ordering and delivery guarantees, schema versioning, and dead-letter handling. Use when designing event flows between services, adding an outbox or broker, implementing event sourcing, or reviewing event contracts and consumer idempotency.
metadata:
  namespace: architecture
  topic: event-driven
---

# Event-Driven Architecture Blueprint

> Generic, project-agnostic blueprint for event-driven systems. Ecosystem-agnostic:
> pair with a per-stack layered CQRS skill for the inside of each service.
> Replace `{project}` with the target system name everywhere.

## 0. Pattern inventory — what this blueprint includes

| Pattern | Included? | Notes |
|---|---|---|
| Domain events (in-process) | ✅ Yes | Raised by aggregates, published after save; §1 |
| Integration events (cross-boundary) | ✅ Yes | Versioned immutable contracts over a broker; §2 |
| Transactional outbox | ✅ Yes | Atomic state+event, relay with SKIP LOCKED; §3 |
| Idempotent consumers + dedupe | ✅ Yes | Dedupe table/store by `eventId`; §4 |
| Event sourcing | ✅ Yes (available) | Append-only store, rehydration, projections, snapshots, upcasters; §5 |
| Saga / process manager | ✅ Yes | Orchestration vs choreography, compensations, timeouts; §6 |
| Delivery guarantees | ✅ Yes | At-least-once end-to-end; effectively-once via dedupe; §4 |
| Ordering | ✅ Yes | No global order; per-aggregate sequencing; §7 |
| Schema versioning / evolution | ✅ Yes | Additive within version; upcasters; §8 |
| Dead-letter queue (DLQ) | ✅ Yes | Bounded retries → DLQ + alerting; §9 |

**Rule for agents:** events are options with trade-offs. Present the choice
(domain events vs outbox vs event sourcing) with costs, and implement the
developer's selection in adoption order: domain events → outbox → consumers →
saga → event sourcing.

## 1. Domain events (in-process)

- Aggregates raise past-tense domain events from behavior methods
  (`publish()`, `rename()`), never from setters.
- Handlers publish **after save**, never before. A failing listener must not
  roll back the saved state: log + swallow or record for retry.
- Listeners are idempotent and fast (same transaction boundary). Slow/failable
  work belongs behind the outbox (§3).

## 2. Integration events (cross-boundary contracts)

- Published to a broker (RabbitMQ/Kafka/NATS) or via HTTP webhooks; consumed by
  other services/micro-frontends.
- **Contract rules**: past-tense names (`PostPublished`, `TagCreated`),
  immutable, versioned (`eventType` + `schemaVersion`), carry ids + facts only —
  never behavior, never internal entity shapes. Additive optional fields within
  a version; bump version to change meaning.
- Every event carries `eventId`, `correlationId`, `causationId`, `occurredAt`.
- Consumers must tolerate unknown fields and missing optional ones.

## 3. Transactional outbox

**Problem:** dual-write (DB commit + broker publish) is not atomic — a crash
between them loses or duplicates events.

**Solution:** write the state change and an outbox row in **one local
transaction**; a relay process claims pending rows (`SELECT ... FOR UPDATE SKIP
LOCKED`), publishes, then marks processed. Publish-then-mark gives
**at-least-once** delivery.

```sql
CREATE TABLE outbox_messages (
  id            UUID PRIMARY KEY,          -- == eventId, dedupe key downstream
  aggregate_type TEXT NOT NULL,
  aggregate_id   TEXT NOT NULL,
  event_type     TEXT NOT NULL,
  schema_version INT  NOT NULL DEFAULT 1,
  payload        JSONB NOT NULL,           -- serialized integration event
  correlation_id UUID NOT NULL,
  causation_id   UUID,
  occurred_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at   TIMESTAMPTZ,              -- null = pending
  attempts       INT NOT NULL DEFAULT 0,
  last_error     TEXT
);
CREATE INDEX ix_outbox_pending ON outbox_messages (occurred_at) WHERE processed_at IS NULL;
```

Rules:
- Cap `attempts`; after N failures move to a dead-letter state and alert — never
  retry forever.
- Payload is the integration-event contract (§2), never the aggregate.
- The relay runs outside request transactions; claim one row at a time.

## 4. Consumers: idempotency & dedupe

- Delivery is **at-least-once** end-to-end. Every consumer must be **idempotent**:
  dedupe by `eventId` in a processed-messages store, committed in the **same
  transaction** as the consumer's effect.
- Consumers must be safe even beyond dedupe (upserts, natural-key checks):
  redelivery after dedupe-row loss must still be a no-op.
- Log `eventId`/`correlationId` on every consume; measure consumer lag.

```sql
CREATE TABLE processed_messages (
  event_id   UUID PRIMARY KEY,
  consumer   TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

## 5. Event sourcing (available, only when justified)

**Trigger (only):** audit/replay/projection-rebuild is a core requirement.
Highest cost in this blueprint — schema discipline is forever. If you only need
"notify others", §1–§4 cover it.

- **Event store**: append-only table, PK `(stream_id, version)`; append is
  atomic + concurrency-checked (expected version). Conflicts surface as errors,
  never silent overwrite.
- **Rehydration**: load aggregate by replaying its events through private
  `when(event)` handlers; clear raised events after replay.
- **Projections**: read models built by idempotent event handlers with
  per-projection checkpoints. Projections are disposable — rebuild = replay
  `readAll(0)` into fresh views.
- **Snapshots**: persist aggregate state at version V for long streams; replay
  only `> V`. Snapshot is a cache — events remain truth.
- **Upcasting**: old payloads stay; readers upcast `schemaVersion N → N+1` on
  load. Never edit stored events.
- Publishing integration events from an event-sourced aggregate still goes
  through the outbox (§3): append events + outbox row in one transaction.

## 6. Saga / process manager

| Style | Owner | Use when |
|---|---|---|
| Orchestration | One process manager owns saga state, sends commands, enforces timeouts | Clear owner, visibility, compensation sequencing needed |
| Choreography | Each step reacts to events, no central state | Simple linear flows, few participants, no compensation complexity |

Rules:
- Saga state is **persisted**, updated in the same transaction as any outbox row
  it emits; handlers idempotent; optimistic concurrency (`@Version`).
- **Commands between steps, events report facts back.** Compensations are
  explicit reverse commands — design them before the happy path.
- **Timeouts are first-class**: store `deadline`, sweep expired sagas →
  `Faulted` + compensate.
- Never hold a transaction open across saga steps; each step is its own transaction.

## 7. Ordering & delivery guarantees

- Assume **no global order** across aggregates/partitions.
- Design effects to be order-tolerant, or sequence per aggregate
  (`aggregateId` + monotonic version check; reject stale versions).
- Exactly-once delivery does not exist across a network boundary; aim for
  at-least-once + idempotent consumers = effectively-once effects (§4).

## 8. Schema evolution

- Additive optional fields within a version; never rename/repurpose fields.
- Bump `schemaVersion` to change meaning; keep consumers tolerant of both
  versions during rollout; upcasters (§5) for stored events.
- Contract tests pin the serialized payload shape per version in CI.

## 9. Failure handling & DLQ

- Bounded retries with backoff → dead-letter state + alert with runbook link.
- Poison messages (schema violations) go straight to DLQ after N attempts;
  never infinite redelivery.
- Replay from DLQ must re-run dedupe (§4) so effects stay exactly-once.

## 10. Adoption order & checklist

1. Domain events in-process (§1) — cheap, always available.
2. Transactional outbox + relay (§3).
3. Integration-event contracts + idempotent consumers (§2, §4).
4. Saga/process manager (§6) when workflows need compensation/timeouts.
5. Event sourcing (§5) only with a replay/audit requirement.

- [ ] Events are versioned, immutable contracts with correlation/causation ids.
- [ ] Outbox row + state change commit atomically; relay uses SKIP LOCKED.
- [ ] Every consumer dedupes by `eventId` in the same transaction as its effect.
- [ ] Saga state persisted with compensations and timeouts designed up front.
- [ ] DLQ + alerts on poison messages; replay re-runs dedupe.
- [ ] Contract tests pin payload shape per `schemaVersion`.
