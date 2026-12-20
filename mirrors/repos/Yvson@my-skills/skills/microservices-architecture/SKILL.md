---
name: microservices-architecture
description: Generic microservices architecture blueprint — service decomposition by bounded context, database-per-service, API gateway and service discovery, inter-service communication (sync HTTP/gRPC vs async events), distributed transactions via saga/outbox, resilience (circuit breaker, retry, bulkhead), observability, deployment (containers/Kubernetes), and strangler-fig migration from a monolith. Use when splitting a monolith into services, designing a new microservices system, reviewing service boundaries, or deciding monolith vs microservices.
metadata:
  namespace: architecture
  topic: microservices
---

# Microservices Architecture Blueprint

> Generic, project-agnostic blueprint for decomposing a system into independently
> deployable services. Ecosystem-agnostic: pair with a per-stack layered CQRS
> skill (e.g. `dotnet-layered-cqrs-architecture`) for the inside of each service.
> Replace `{project}` with the target system name everywhere.

## 0. Pattern inventory — what this blueprint includes

| Pattern | Included? | Notes |
|---|---|---|
| Service decomposition by bounded context | ✅ Yes | One service per bounded context/aggregate cluster; seam rules in §2 |
| Database per service | ✅ Yes | No shared DB, no cross-service joins; §3 |
| API gateway / edge routing | ✅ Yes | Single entry point, auth termination, rate limiting; §4 |
| Service discovery | ✅ Yes | DNS/Kubernetes Services or registry; §4 |
| Sync communication (HTTP/gRPC) | ✅ Yes | For queries needing immediate answers; timeouts mandatory; §5 |
| Async communication (events) | ✅ Yes | For facts/notifications; at-least-once + idempotent consumers; §5 |
| Distributed transactions (saga) | ✅ Yes | Orchestration vs choreography, compensations; §6 |
| Transactional outbox | ✅ Yes | Atomic state+event per service; §6 |
| Resilience (circuit breaker, retry, bulkhead, timeout) | ✅ Yes | §7 |
| Observability (traces/metrics/logs, correlation) | ✅ Yes | §8 |
| Deployment (containers, Kubernetes, GitOps) | ✅ Yes | §9 |
| Strangler-fig migration | ✅ Yes | Incremental extraction from a monolith; §10 |
| Monolith-first guidance | ✅ Yes | When NOT to use microservices; §1 |

**Rule for agents:** microservices are an organizational scaling tool, not a
default. Present the monolith alternative with trade-offs (§1) and implement
the developer's selection. Never split by technical layer.

## 1. When microservices — and when not

| Signal | Favors microservices | Favors modular monolith |
|---|---|---|
| Teams | Multiple teams blocked on one deploy pipeline | One team, one deploy |
| Scale | Services scale independently (hot path vs cold) | Uniform load |
| Release cadence | Services must ship independently | Coordinated releases acceptable |
| Fault isolation | One service's failure must not cascade | Failure blast radius acceptable |
| Complexity budget | Org can operate K8s, tracing, on-call per service | Small team, no platform support |

Default: start with a **modular monolith** (layered CQRS skill §2 boundaries
inside one deployable). Extract a service only when a §1 signal is real and
measured. Premature distribution trades compile-time coupling for runtime
coupling plus network failure modes.

## 2. Decomposition rules

- **Seam = bounded context / aggregate cluster**, never technical layers
  (no `user-service` + `order-service` + `shared-db-service`).
- **One aggregate per service boundary** for writes; cross-service reads via
  APIs or replicated projections (§5).
- **No shared mutable state**: no shared DB, no shared in-memory cache, no
  distributed transactions across services.
- **Shared kernel is tiny**: contracts package (integration events, DTOs) +
  design system only. Never share Domain/Application code between services.
- **Independent deployability**: own build, own CI/CD, own database, own
  `ErrorHandler`/health endpoints. If two services must deploy together, the
  seam is wrong.

```mermaid
flowchart TD
    CLIENT["Clients"] --> GW["API Gateway<br/>auth · routing · rate limit"]
    GW --> SA["Service A<br/>bounded context A + DB A"]
    GW --> SB["Service B<br/>bounded context B + DB B"]
    SA -->|"events (outbox)"| BUS["Message broker"]
    BUS --> SB
    SA -.->|"sync query (timeout)"| SB
```

## 3. Data ownership

- **Database per service** (PostgreSQL default): schema, migrations, backups,
  and PITR owned per service. Expand/contract migrations; never alter another
  service's tables.
- **No cross-service joins or foreign keys.** Denormalize read models locally
  from events (§5) when a query spans contexts.
- **Consistency**: strong within a service (one transaction); eventual across
  services (saga/outbox, §6). State this explicitly per workflow.

## 4. Edge: gateway, discovery, config

- **API gateway** (Ingress/Gateway API, Kong, cloud LB): TLS termination,
  authentication (JWT validation), rate limiting, request routing by path/host,
  correlation-id injection. Business logic never lives in the gateway.
- **Service discovery**: Kubernetes Services/DNS by default; Consul/Eureka only
  outside K8s. Clients address logical names, never IPs.
- **Configuration**: environment-injected (12-factor); secrets via secret
  manager → platform secrets (§9). Same artifact in every environment.

## 5. Inter-service communication

| Need | Style | Rules |
|---|---|---|
| Query needing immediate answer | Sync HTTP/gRPC | Timeout + circuit breaker (§7); idempotent reads; versioned contracts (`/api/v1/...`) |
| Fact other services must react to | Async events via broker | Transactional outbox (§6); at-least-once; idempotent consumers (dedupe by `eventId`); DLQ on poison |
| Command to another service | Async command via broker or saga (§6) | Never fire-and-forget HTTP inside a transaction |

- Events are **immutable, versioned contracts** (`eventType` + `schemaVersion`):
  past-tense names, ids + facts only, additive optional fields within a version.
- Propagate `correlationId` + `causationId` on every hop (headers/messages).
- Assume **no global ordering**; sequence per aggregate when order matters.

## 6. Distributed transactions: outbox + saga

- **Transactional outbox**: write state change + outbox row in one local
  transaction; a relay publishes with `SKIP LOCKED` claiming; publish-then-mark
  gives at-least-once. Consumers dedupe by `eventId`.
- **Saga (orchestration)**: one process manager owns state, sends commands,
  reacts to replies, enforces timeouts, runs compensations. Persist saga state
  with optimistic concurrency (`@Version`).
- **Saga (choreography)**: each service reacts to events; acceptable only for
  linear, compensation-free flows. Migrate to orchestration when it grows.
- Compensations are explicit reverse commands — design them before the happy path.

## 7. Resilience baseline

- **Timeouts on every outbound call** (sync and async publish paths).
- **Circuit breaker** per dependency; **bounded retries with jittered backoff**
  for idempotent operations only; **bulkheads** (separate pools/threads per
  dependency); **rate limiting** at the gateway.
- **Graceful shutdown**: drain in-flight requests, stop claiming outbox rows,
  finish in-flight publishes before exit.
- Surface dependency failures as typed errors with retry affordances — never
  blank success states.

## 8. Observability

- **Tracing**: OpenTelemetry end-to-end; `correlationId` is the trace-context
  carrier across gateway → services → broker → consumers.
- **Metrics/logs**: per-service golden signals (latency, traffic, errors,
  saturation) + outbox lag, consumer lag, DLQ depth. Structured logs with
  `correlationId`, service, version; no PII/secrets.
- **SLOs & alerts**: per-service availability/latency SLOs with error-budget
  alerts; every alert links a runbook.

## 9. Deployment & platform

- **Containers**: immutable images, non-root, health/readiness probes wired to
  the service's health endpoints, resource requests/limits, HPA, PDB.
- **Kubernetes**: one Deployment/Service per service; NetworkPolicy default-deny;
  ingress via Gateway API + cert-manager. Helm chart per service (shared chart,
  per-service values).
- **CI/CD**: lint/typecheck/test/build → immutable tag → GitOps promotion
  (preview → staging → prod) with canary/metric gates and rollback = previous tag.
- **IaC**: Terraform/Pulumi modules for network, database, broker, object storage.

## 10. Strangler-fig migration from a monolith

1. Carve seams inside the monolith first (module boundaries, no shared tables
   across contexts).
2. Extract one context at a time behind the gateway facade; dual-publish events
   during cutover.
3. Move reads first (replicated projections), then writes; keep the monolith as
   a consumer of the extracted service's events until cutover completes.
4. Decommission the monolith module only after contract tests pass against the
   new service in production traffic shadow mode.

## 11. Agent checklist

- [ ] Seam is a bounded context, not a technical layer; no shared DB/state.
- [ ] Each service: own DB, own CI/CD, own health endpoints, independently deployable.
- [ ] Sync calls have timeouts + circuit breakers; async flows use outbox + idempotent consumers.
- [ ] Multi-step workflows use saga with persisted state, compensations, timeouts.
- [ ] `correlationId` propagates gateway → service → broker → consumer.
- [ ] Observability wired per service (OTel traces, golden-signal metrics, structured logs).
- [ ] Monolith alternative presented with trade-offs before splitting (§1).
