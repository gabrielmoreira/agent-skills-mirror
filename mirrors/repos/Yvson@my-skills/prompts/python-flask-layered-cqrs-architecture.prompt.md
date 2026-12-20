# Python Flask Layered CQRS Architecture Prompt — copy-paste into any project

> Paste everything below the markers into a new chat/agent session in the target
> project (or save as that repo's `.github/prompts/python-flask-layered-cqrs-architecture.prompt.md`).
> Source of truth: the user-level `python-flask-layered-cqrs-architecture` skill
> (`~/.copilot/skills/python-flask-layered-cqrs-architecture/SKILL.md`). If this prompt and the skill
> disagree, the skill wins — update this file from the skill.
> Replace `{project}` with the target artifact name throughout.

---

You are working in a Python project that must follow the layered CQRS architecture
blueprint below. Apply it to every design, code change, and review. If the existing
codebase conflicts with the blueprint, flag the conflict explicitly instead of
silently following the old code. Event-sourcing, outbox, saga, EDA, and
microservices are first-class options of this blueprint (see "Event-driven &
distributed options" below): present them with trade-offs and implement the
ones selected for the task.

## Stack

Python 3.12+ / Flask 3.x (gunicorn) · hand-rolled handlers/mediators (CQRS) · Marshmallow/Pydantic validation · dataclass DTOs · SQLAlchemy 2.x + PostgreSQL + Alembic · Flask-JWT-Extended · flasgger/apispec (OpenAPI) · pytest + unittest.mock · Testcontainers (PostgreSQL) for integration tests · Kubernetes + Helm/Kustomize · API gateway/ingress · S3-compatible object storage · Terraform/Pulumi · OpenTelemetry/Prometheus/Grafana · GitHub Actions → registry → GitOps (full system blueprint in the skill §13).

## Structure (layered / ports-and-adapters, dependencies point inward)

```
{project}_api/            Flask adapter + composition root (app factory/blueprints, thin views)
{project}_application/    CQRS use cases — depends ONLY on domain
{project}_domain/         Aggregates + ports (Protocols) — ZERO framework dependencies
{project}_persistence/    SQLAlchemy adapter — depends ONLY on domain
tests/                      Unit/ + Integration/ (Testcontainers)
infra/                        terraform/ + k8s/ + environments/ (platform, §13 — no module refs)
docker-compose.yml            system-level local dev (gateway + services + Postgres + broker + S3Mock)
```

Rules: Domain → nothing. Application → Domain only (no JPA/HTTP/Persistence).
Persistence → Domain only. API → Application + Persistence (DI wiring only).
Views talk to application services only — never repositories or sessions.

## Host split: create_app() vs registrars (composition root)

The API package is the composition root — the only place that knows concrete
layers. Keep bootstrap and wiring strictly separate; mixing them erodes every other rule.

**`create_app()` — HOW the process starts (bootstrap only):**
- `def create_app(config=None) -> Flask:` in `api/app.py`; `wsgi.py` exposes
  `app = create_app()` for gunicorn. Config loaded from config object/env.
- Calls registrars in order: `register_persistence(app)` →
  `register_application(app)` → `register_api(app)`. No business services here.
- Exclude from coverage; exercised by integration tests with test config.

**Registrar functions — WHAT the app contains (registration only, one per package):**
- Persistence: engine/session factory, `UnitOfWork` + repositories in `app.extensions`.
- Application: handler/service wiring, domain-event listeners.
- API: blueprints, Flask-JWT-Extended, health endpoints, OpenAPI, CORS, errorhandlers.
  Never register repositories/sessions here.
- Profiles via config objects (`FLASK_ENV`); secrets via env
  (`DATABASE_URL`, `PG*`, `JWT_SECRET_KEY`) or secret store — never in files.

## Domain (robust DDD)

- `AggregateRoot`: `UUID id` (private attribute), audit `created_at`/`updated_at`/`deleted_at`,
  collected domain events. Construction only via factory classmethods — no public
  setters, no SQLAlchemy annotations on aggregates (Persistence adapts via models).
- **Rich aggregates** (`domain/aggregate/`): one root per consistency boundary and
  per transaction; behavior methods enforce invariants (raise `DomainException`)
  and raise domain events; child entities reachable only through the root; other
  aggregates referenced by id (`author_id` UUID, no User navigation).
- **Value objects** (`domain/valueobject/`): immutable frozen dataclasses, validated
  at construction, equality by value (`Slug`, `Email`, `Money`) — raw `str`/`UUID`
  for ruled concepts is a defect. **Domain services** (`domain/service/`): pure,
  stateless rules spanning aggregates (e.g. tag resolution). Ubiquitous language
  everywhere: names, methods (`publish()`, `assign_tag()`), errors, API contracts, tests.
- Rule placement: invariants on aggregates/value objects (final authority) →
  cross-aggregate rules in domain services → input shape in Marshmallow/Pydantic
  schemas (mirror, for early errors) → authZ/visibility in views/handlers → DB
  constraints in SQLAlchemy mappings + Alembic. Handlers orchestrate (load →
  behavior → commit → dispatch events); they never set attributes or re-implement rules.
- Ports live here: `PostRepository` (Protocol), `UnitOfWork`, `CurrentUserPort`,
  `FileStoragePort`, `EventStore`, `OutboxWriter`.

## Application (CQRS vertical slices, grouped by aggregate)

For each use case create the full slice under `application/{aggregate}/`:
`command.py`/`query.py`, `handler.py`, `validator.py`, `mapper.py`, `response.py`:

- Command/Query: immutable dataclasses (`CreatePostCommand`, `GetAllPostsQuery`).
- Handler: plain application-service class, inject ports only. Flow: load aggregate
  (or factory-create it) → invoke behavior methods (invariants enforced by the
  aggregate) → save via port → Unit-of-Work commits → dispatch raised domain
  events → map aggregate→response. Never set aggregate attributes directly.
  Queries: read-only session → port query → map. Visibility rules
  (admin=all, user=own, anonymous=published) in query handlers.
- Validator: Marshmallow/Pydantic schema for the command (skip only for
  parameterless queries). Runs in views before the handler.
- Mapper: mapper functions (Aggregate→Response; request values feed factories).
- Response: DTO dataclasses — never return aggregates/models.
- Shared: typed errors (`EntityNotFoundError`, …), Flask errorhandlers (Problem JSON),
  helpers (slug logic lives in the `Slug` value object).
- Expected failures: typed exceptions mapped once in errorhandlers — never null bodies.
  Unexpected exceptions: only via errorhandlers → Problem JSON.
- DI (`register_application`): handler/service wiring, domain-event listeners.
  JWT config lives in the API package.

## Persistence (SQLAlchemy adapter)

- SQLAlchemy models + repository adapters implementing domain ports; `TypeDecorator`s
  for value objects; explicit column types/lengths.
- Alembic migrations own the schema (`migrations/`); `create_all` only for tests/dev.
- Audit stamps via aggregates; reads use queries/projections in read-only sessions;
  aggregate repos add query methods.
- DI (`register_persistence`): engine/session factory, `UnitOfWork`, repositories;
  connection via `PGHOST/PGPORT/PGDATABASE/PGUSER/PGPASSWORD` env or `DATABASE_URL` config.

## API (thin Flask adapter)

- Views: one Blueprint per aggregate, `@jwt_required()` / role checks per view
  (`optional=True` for public reads), OpenAPI annotations, delegate to application
  services. Body is only: log → delegate → `jsonify`. No business logic.
- Auth: Flask-JWT-Extended against an external identity authority; roles such as
  `ADMIN`/`USER`. Secrets (`JWT_SECRET_KEY`, `PG*`) from environment only —
  never commit real ones.
- Health: `/health/live` + `/health/ready` for K8s probes (§13.2).

## Request lifecycle

View → JWT + schema validation → Handler (Unit-of-Work scope) → Repository port →
PostgreSQL (single transaction on commit) → Response DTO → HTTP status via errorhandlers.
Validation failure short-circuits to Problem JSON 400 before the handler runs.


## Testing

- Unit: pytest + unittest.mock; domain tests need no mocks; handler tests mock
  ports and assert orchestration (save called, events dispatched). Mirror folders:
  `tests/unit/domain/`, `tests/unit/handler/`, `tests/unit/validator/`, `tests/unit/view/`
  (Flask test client with mocked services).
- Integration: `create_app(TestingConfig)` + Testcontainers PostgreSQL and broker
  where messaging is involved; Alembic owns schema; reset DB per test
  (truncate via session fixture); test JWTs via `create_access_token`. One shared
  container per suite (session-scoped fixture), never per class. No SQLite substitutes.


## Event-driven & distributed options (first-class — offer to the developer, implement the selection)

This blueprint's core is synchronous CQRS; event-sourcing, the transactional
outbox, saga/process-manager, broker messaging, EDA, and microservices are
first-class options available from the start. Offer them to the developer with
their trade-offs and implement the selection completely from this section (in
this order), keeping the application-service transaction as the single
transactional boundary: outbox/saga rows join that transaction, broker
publishing NEVER happens inside it. Delivery is at-least-once everywhere: every
consumer must be idempotent (dedupe by `eventId`), every message carries
`correlationId` + `causationId`, events are immutable and versioned
(`schemaVersion`; additive optional fields only).
Choose per need: same-service side effects → step 1; reliable cross-service
reactions → steps 2–3; multi-step workflows with compensation → step 4;
audit/replay/read-model rebuilds → step 5; independent deploy/scale per bounded
context → step 6.

1. **Domain events (in-process)** — prerequisite for everything else. Event types
   in Domain (past-tense records with `eventId`/`occurredAt`/`correlationId`);
   aggregates collect them (`registerEvent()`/`domainEvents()`/`clearDomainEvents()`)
   from behavior methods, not setters. Handlers: persist → commit → publish/fire
   events → clear. Listeners in Application; idempotent, fast, failures
   logged/swallowed (never roll back a committed request). Atomicity needs step 2.
2. **Transactional outbox + broker** — for reliable cross-service publishing.
   pika (RabbitMQ) / confluent-kafka (Kafka) or a thin hand-rolled publisher; Testcontainers broker containers for tests. Table `outbox_messages(id=eventId, aggregate_type, aggregate_id,
   event_type, schema_version, payload jsonb, correlation_id, causation_id,
   occurred_at, processed_at NULL, attempts, last_error)` + partial index on
   pending rows. Port `OutboxWriter.enqueue(event, aggregateId)` in Domain;
   JPA implementation in Persistence writing via the SAME transaction so handler
   does `save(...); outbox.enqueue(...); return` atomically (commit on return).
   Relay publisher (scheduled): own transaction per batch, fetch pending with
   `FOR UPDATE SKIP LOCKED`, publish → mark processed (crash between = redeliver,
   consumers dedupe), cap attempts → dead-letter + alert. Payload is the
   integration-event contract (step 3), never the entity/domain event.
3. **Integration events & consumers (EDA)** — contracts in a `{project}-contracts`
   module (or duplicated per service with schema tests; never reference another
   service's Domain/Application): past-tense immutable records with
   `eventId/correlationId/causationId/occurredAt/schemaVersion` + ids/facts only.
   Consumers dedupe via a `processed_messages(event_id PK, consumer, processed_at)`
   table written in the SAME transaction as the consumer's effect — that pairing
   makes at-least-once effectively-once. Assume no global ordering (tolerate
   out-of-order or sequence per aggregate); bounded retries → DLQ + alert; log ids.
4. **Saga / process manager** — for multi-step workflows with waiting states,
   timeouts, or compensations. Orchestration (default): a process manager owns
   persisted saga state (`correlationId` = natural key, `currentState`, `deadline`,
   retry count, optimistic-concurrency `version` column) in the owning service's DB;
   steps exchange COMMANDS out (`IndexPostCommand`) and EVENTS back (`PostIndexed`);
   compensations are explicit reverse commands designed upfront; timeouts via
   stored deadline + scheduled sweep/delayed message → `Faulted` + compensate.
   Saga state + emitted outbox commands commit together; handlers idempotent;
   never hold a transaction across steps. Choreography (each service reacts to
   the previous event, step 3) only while flows stay linear/compensation-free.
5. **Event sourcing** — ONLY when audit/replay/projection-rebuild is core (highest
   cost; "notify others" needs steps 1–3, not this). PostgreSQL append-only store:
   `events(stream_id, stream_type, version, event_type, schema_version, payload
   jsonb, metadata jsonb, created_at, PK(stream_id, version))` + global replay index.
   Port `EventStore { append(stream, expectedVersion, events); load(stream);
   readAll(fromVersion); }` in Domain, SQLAlchemy adapter in Persistence. Aggregates
   rehydrate by replay (`rehydrate(history)` → private `when(event)`), raise events
   from behavior; appends are optimistic-concurrency-checked (conflict → 409).
   Upcast old payloads on read, never rewrite history; snapshots are caches only.
   Query side becomes projections (event handlers building read tables with
   checkpoints; rebuild = replay from 0); integration events still exit via the
   outbox in the same transaction as the append. Migrate via dual-write → backfill
   → cut reads to projections → drop state tables.
6. **Microservices** — split along bounded-context/aggregate seams only for
   independent deploy/scale/team ownership (e.g. content vs external Identity,
   already JWT-separated; `Post`+`Tag` usually stay together). Database per
   service — no shared DB/joins/FKs; cross-service facts via steps 2–3, sync APIs
   only for immediate-answer queries (timeouts + circuit breaker + fallback);
   never 2PC/XA. Each service is a full copy of this blueprint (own
   domain/application/persistence/api/tests, migrations, CI, health endpoints)
   plus a `contracts` module; shared code limited to Contracts. Auth stays
   JWT-validation against the same external authority — services never call each
   other to check tokens. Migrate strangler-style: one context at a time,
   dual-publish during cutover. Add gateway/routing, one org-wide broker choice,
   `correlationId` propagation, per-service docker-compose for local dev.

Combined target shape per service: Domain (aggregates, domain events, ports incl.
`EventStore`) · Application (handlers, projections, process managers, consumers,
`OutboxWriter` port) · Persistence (JPA, outbox+relay, event store, saga store,
dedupe store) · API (bootstrap/config per Host split + hosted relay/consumers)
· Contracts (integration events only) · Tests (unit + Testcontainers Postgres,
+ broker when messaging). Adoption order: 1 → 2 → 3 → 4 → 5 (only if justified) → 6.

## System & infrastructure (multi-service systems — skill §13)

When the project is many microservices (§10.6), apply the system blueprint:
- **Topology:** gateway/ingress (TLS, routing, rate limiting, edge CORS,
  `correlationId` injection) in front; services never share DBs/buckets/queues;
  cross-service facts only via outbox/broker (§10 steps 2–3) or versioned sync
  APIs; JWT validated locally per service against the external authority.
- **Kubernetes per service:** Deployment (immutable image tag, ≥2 replicas prod,
  resource requests/limits, non-root), liveness + readiness probes (Actuator /
  SmallRye Health), Service, HPA, PodDisruptionBudget, default-deny
  NetworkPolicy, ConfigMap (non-secret) + Secret from external secret store.
  Stateful infra (Postgres, broker): managed cloud services preferred, or
  operators (CloudNativePG, RabbitMQ/Kafka operators) in-cluster. Graceful
  SIGTERM drain (readiness off → finish requests/relay batches → exit).
- **Data/broker/storage ops:** Postgres per service with PITR backups, PgBouncer,
  migrations as release jobs (Flyway, expand/contract, never auto-migrate per
  replica); one org-wide broker with DLQs, replay tooling, lag alerts;
  S3-compatible storage behind a Domain `FileStoragePort` (bucket per service,
  encryption, lifecycle rules, presigned-URL uploads/downloads — bytes never
  proxy the API).
- **Config/secrets:** env-injected config (12-factor, same image every env);
  secrets only in a secret manager → K8s Secrets (external-secrets/CSI);
  never in git or images; CI secret-scans every PR.
- **Observability:** OpenTelemetry traces/metrics/logs in every service,
  `correlationId` propagated HTTP→handler→outbox→broker→consumer; RED metrics,
  outbox-age/DLQ-depth/lag dashboards; per-service SLOs with burn-rate alerts
  and runbooks.
- **IaC:** Terraform/Pulumi modules (cluster, DBs, broker, buckets, DNS, IAM
  least-privilege) per environment, remote locked state, PR-reviewed plans;
  local kind/k3d parity with prod shapes.
- **CI/CD:** build → unit + Testcontainers integration + contract
  tests → image scan → push immutable tag (SHA+semver) → GitOps/pipeline deploy
  → Alembic migration job → rolling/canary rollout with metric gates → rollback
  by previous tag. Promote dev→staging→prod by re-tagging the same image.
- **Local dev:** root `docker-compose.yml` runs the full system (services,
  per-service Postgres, broker, S3Mock); Testcontainers/Testcontainers mirror it in CI.
- **Resilience/security baseline:** timeouts + bounded jittered retries +
  circuit breakers on outbound calls; TLS everywhere; default-deny policies;
  image/dependency scanning; tested restore drills; PII encryption at rest.
- **Copy-ready assets** (in the skill folder `~/.copilot/skills/python-flask-layered-cqrs-architecture/`):
  `references/helm-chart/` (Deployment/Service/HPA/PDB/NetworkPolicy/Ingress),
  `references/k8s/base/` (Gateway API + cert-manager + HTTPRoute example),
  `references/terraform/modules/` (network/postgres/broker/s3), `references/otel/`
  (collector + service telemetry), `references/github-actions/ci-cd.yml`,
  `references/loadtest/k6-smoke.js`, `references/drills/runbooks.md` (restore/DLQ/chaos
  drills, cost guardrails, multi-region decision). `reference-impl/src/` is a runnable
  minimal service (build + tests green incl. Testcontainers/Testcontainers);
  `reference-impl/system/` is a validation scaffold generated from the skill alone.
  Prefer copying these over writing manifests from scratch.

## Known warts — do not copy

Legacy anemic JPA entities in older code (new aggregates follow the robust DDD
model above); inconsistent not-found handling (null vs typed exceptions);
response DTOs flattening dates/enums to `String`; soft-delete stamp with hard
delete; authentication types leaking into the Domain port; god bootstrap/config
classes with business logic; Hibernate auto-DDL in prod; permissive CORS;
JWT shortcuts outside dev; sample secrets in dev settings; duplicated
related-aggregate resolution; missing pagination/timeouts.
In new code: typed exceptions (or `Result<T>`) mapped once, strongly-typed DTOs,
secrets via env, timeouts on every outbound call.

## Your task

<describe the feature/fix/review here, e.g. "Add a PublishPost use case following
the slice recipe: Command/Handler/Validator/Mapper/Response + thin controller/resource
action + repository port method + unit tests">

Before coding, state which layers/files you will touch and confirm no dependency
rule is violated. After coding, verify: build passes, unit tests pass, and (for
HTTP/DB behavior) Testcontainers integration tests pass.
