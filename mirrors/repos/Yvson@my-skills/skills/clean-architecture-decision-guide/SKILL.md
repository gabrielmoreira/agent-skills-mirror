---
name: clean-architecture-decision-guide
description: Generic clean/hexagonal architecture decision guide — layered vs hexagonal vs onion vs CQRS-lite, when each style pays off, dependency-direction rules, ports-and-adapters boundaries, and how to choose (or reject) DDD, event sourcing, outbox, saga, and microservices for a given project. Use when starting a new project, reviewing an existing architecture, deciding between monolith/modular-monolith/microservices, or when an agent must justify an architectural choice with trade-offs.
metadata:
  namespace: architecture
  topic: clean-architecture-decisions
---

# Clean Architecture Decision Guide

> Generic, project-agnostic guide for choosing an architecture style and
> justifying it. Pair with a per-stack layered CQRS skill for implementation
> detail. Replace `{project}` with the target system name everywhere.

## 0. How to use this guide

1. Answer the §5 questions for the project (team size, scale, change rate,
   compliance, lifespan).
2. Pick the **simplest style that satisfies the answers** (§2–§4).
3. Record the decision as an ADR (context, decision, alternatives, consequences).
4. Revisit only when a §5 answer changes measurably — not on fashion.

**Rule for agents:** never impose an architecture silently. Present the
options with trade-offs (§6 matrix), recommend one with reasons tied to the
project's §5 answers, and implement the developer's selection.

## 1. The one rule every style shares

**Dependencies point inward.** Inner layers (domain) know nothing about outer
layers (frameworks, HTTP, databases). Outer layers depend on inner ones;
inner layers define ports (interfaces) that outer layers implement.

```mermaid
flowchart TD
    APP["Adapters / UI<br/>controllers · components · CLI"]
    APL["Application<br/>use cases · handlers · validators"]
    DOM["Domain<br/>aggregates · value objects · ports"]
    INF["Infrastructure<br/>DB · HTTP clients · brokers"]
    APP --> APL
    APL --> DOM
    INF --> DOM
    APP --> INF
```

Forbidden in every style: Domain → framework/HTTP/DB types; Application →
Infrastructure concrete classes; UI → repositories directly.

## 2. Style catalog — what each one is

| Style | Core idea | Pays off when | Costs |
|---|---|---|---|
| **Layered (N-tier)** | UI → Application → Domain ← Infrastructure, strict one-way deps | Default for most business APIs; clear boundaries, testable core | Boilerplate; layer leakage if undisciplined |
| **Hexagonal (ports & adapters)** | Domain defines inbound/outbound ports; adapters implement them (HTTP, DB, broker) | Multiple inbound channels (REST + CLI + events) or swappable infrastructure | Indirection; port proliferation if over-applied |
| **Onion** | Domain at center, application services around it, infrastructure at edge; deps only inward | Same as hexagonal, with explicit domain-service layer | Similar to hexagonal; choose one vocabulary per repo |
| **CQRS-lite** | Command/query separation with dedicated handlers, single model/store | Read/write shapes diverge; handlers need independent evolution | More files per use case; unjustified for trivial CRUD |
| **Modular monolith** | Layered/CQRS inside one deployable, module boundaries enforced | One team/deployable, but domain complexity is real | Boundary discipline is social + lint-enforced, not physical |
| **Microservices** | Modular monolith split per bounded context, DB per service | §5 signals: multiple teams, independent scaling/release | Network failure modes, distributed transactions, ops cost |

Hexagonal, onion, and layered are the **same dependency rule** with different
vocabulary. Pick one per repository and use its terms consistently; do not mix.

## 3. DDD depth — how much domain modeling

| Depth | Model | Use when |
|---|---|---|
| Anemic | DTO-shaped classes + service logic | Trivial CRUD, short-lived code, no invariants |
| **Robust (default)** | Rich aggregates, value objects, invariants on the model, domain services for cross-aggregate rules | Business rules must hold regardless of entry point (API, CLI, events) |
| Event-sourced | Aggregates rehydrated from events; projections for reads | Audit/replay/temporal queries are core requirements |

Robust DDD is the default in this skill family. Anemic is acceptable only when
the domain has no invariants worth protecting — state that explicitly in the ADR.

## 4. Distribution depth — how far to go

| Depth | Shape | Use when |
|---|---|---|
| In-process events | Domain events after save, same app | Same-app side effects (audit, cache invalidation) |
| Outbox + broker | Transactional outbox, integration events, idempotent consumers | Other services/apps must react reliably |
| Saga | Orchestrated/choreographed multi-step workflows with compensations | Workflows span services/aggregates with waits or failures |
| Event sourcing | Event log as source of truth + projections | Replay/audit is a core requirement |
| Microservices | Independent deployables per bounded context | §5 organizational signals are real |

Adoption order is top-to-bottom; each step builds on the previous. Never adopt
a deeper level without the shallower ones in place.

## 5. Decision questions (answer before choosing)

1. **Team**: how many engineers/teams will own this? One deploy pipeline or many?
2. **Scale**: uniform load, or hot/cold paths that scale independently?
3. **Change rate**: how often do business rules change vs infrastructure?
4. **Lifespan**: prototype (weeks) or long-lived product (years)?
5. **Compliance**: audit trail, replay, or data-residency requirements?
6. **Ops maturity**: can the org run K8s, tracing, per-service on-call?
7. **Channels**: one API, or REST + CLI + events + workers?

## 6. Decision matrix

| If the answer is… | Choose | Avoid |
|---|---|---|
| 1 team, uniform load, prototype lifespan | Layered monolith, anemic-to-robust DDD as needed | Microservices, event sourcing |
| 1 team, long-lived, rich business rules | Modular monolith + robust DDD + CQRS-lite | Premature service split |
| Multiple teams blocked on one pipeline | Modular monolith first; extract services per §5 signals | Big-bang microservices rewrite |
| Audit/replay is a core requirement | Event sourcing (§4) inside the chosen style | Ad-hoc audit tables bolted on later |
| Multiple inbound channels (API + CLI + events) | Hexagonal ports & adapters | Framework types leaking into domain |
| Workflows span aggregates with compensation | Saga (§4) | Distributed transactions, multi-root transactions |

## 7. Anti-patterns to reject in review

- Splitting by technical layer into "services" (`auth-service`, `db-service`).
- Shared database across services; cross-service joins/foreign keys.
- Domain importing framework/HTTP/ORM types.
- Anemic models with invariants re-implemented in every handler/validator.
- Event sourcing adopted for "notifications" (use outbox + events instead).
- Microservices adopted before modular-monolith boundaries exist.
- God composition root with business logic (bootstrap files stay wiring-only).

## 8. Recording the decision (ADR template)

```markdown
# ADR-NNNN: {title}
- Status: proposed | accepted | superseded by ADR-MMMM
- Context: §5 answers + forces at play
- Decision: chosen style/depth from §2–§4
- Alternatives considered: rejected options with §6 reasons
- Consequences: costs accepted, revisit triggers (§5 answer changes)
```

## 9. Agent checklist

- [ ] §5 questions answered (or explicitly marked unknown) before recommending.
- [ ] Simplest sufficient style chosen; deeper options presented with trade-offs.
- [ ] Dependency direction (§1) stated and enforceable (lint/import rules).
- [ ] DDD depth (§3) and distribution depth (§4) chosen independently.
- [ ] Decision recorded as an ADR with revisit triggers.
