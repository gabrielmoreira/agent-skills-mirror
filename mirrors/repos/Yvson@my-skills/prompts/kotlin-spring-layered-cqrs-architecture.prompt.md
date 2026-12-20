# Kotlin Spring Layered CQRS Architecture Prompt — copy-paste into any project


> Paste everything below the markers into a new chat/agent session in the target
> project (or save as that repo's `.github/prompts/kotlin-spring-layered-cqrs-architecture.prompt.md`).
> Source of truth: the user-level `kotlin-spring-layered-cqrs-architecture` skill
> (`~/.copilot/skills/kotlin-spring-layered-cqrs-architecture/SKILL.md`). If this prompt and the skill
> disagree, the skill wins — update this file from the skill.
> Replace `{project}` with the target name throughout.

---

You are working in a project that must follow the layered CQRS architecture
blueprint below. Apply it to every design, code change, and review. If the existing
codebase conflicts with the blueprint, flag the conflict explicitly instead of
silently following the old code. Event-sourcing, outbox, saga, EDA, and
microservices are first-class options of this blueprint (see "Event-driven &
distributed options" below): present them with trade-offs and implement the
ones selected for the task.

## Stack

JDK 21+ / Kotlin 2.x / Spring Boot 3.x · Spring Modulith events + application services (CQRS) · Bean Validation · data-class DTOs · Spring Data JPA/Hibernate + PostgreSQL + Flyway · Spring Security JWT (Nimbus) · OpenAPI (springdoc) · JUnit 5 + MockK/Mockito · Testcontainers (PostgreSQL) for integration tests · Kubernetes + Helm/Kustomize · API gateway/ingress · S3-compatible object storage (Adobe S3Mock locally) · Terraform/Pulumi · OpenTelemetry/Prometheus/Grafana · GitHub Actions → registry → GitOps (full system blueprint in the skill §13).

## Structure (layered / ports-and-adapters, dependencies point inward)

```
src/main/kotlin/{project}/api/            Spring MVC adapter + composition root (@SpringBootApplication/config, thin controllers)
src/main/kotlin/{project}/application/    CQRS use cases — depends ONLY on domain
src/main/kotlin/{project}/domain/         Aggregates + ports (interfaces) — ZERO Spring/JPA dependencies
src/main/kotlin/{project}/persistence/    Spring Data JPA adapter — depends ONLY on domain
src/test/kotlin/{project}/                 Unit/ + Integration/ (Testcontainers)
infra/                                     terraform/ + k8s/ + environments/ (platform, §13 — no module refs)
docker-compose.yml                         system-level local dev (gateway + services + Postgres + broker + S3Mock)
```

Rules: Domain → nothing. Application → Domain only (no framework/ORM/HTTP).
Persistence → Domain only. API → Application + Persistence (DI wiring only).
Views talk to application services only — never repositories or sessions.

## Host split: @SpringBootApplication vs @Configuration (composition root)


## 3. Layer responsibilities

### Domain (`{project}_domain`) — the core (robust DDD, §3.1)
- `AggregateRoot`: `id` (private setter via backing field + read-only accessor), audit `created_at`/`updated_at`/`deleted_at`, collected domain events (§10.1). Identity assigned by factory methods (`create(...)`), never by setters/initializers.
- **Aggregates**: one root per consistency boundary, private setters, behavior methods enforcing invariants and raising domain events. Child entities/value objects reachable only through the root. JPA annotations do NOT live here — Persistence maps via separate models adapted to domain ports (see §3.1 ORM consequences).
- **Value objects**: immutable types validated in constructors/factories, equality by value — e.g. `Slug`, `Email`, `Money`, `DateRange`. Primitive obsession is a defect.
- **Domain services**: stateless rules spanning aggregates. Pure domain logic — no I/O, no repositories, no framework.
- Ports: interfaces — `PostRepository`, `CurrentUserPort`, `FileStoragePort` (§13.4), `EventStore` (§10.5), `OutboxWriter` (§10.2). One repository port per aggregate root.
- Full modeling rules and sketches: §3.1.

#### 3.1 Robust DDD modeling (Domain)

The Domain is a rich model, not a data bag. Every rule below is mandatory for new code; handlers and validators complement the model, they never replace it.

**Building blocks**

| Block | Where | Rules |
|---|---|---|
| Aggregate root | `domain/aggregate/` | One per consistency boundary; only entry point for changes; private setters; behavior methods enforce invariants + raise events; repositories load/save roots only |
| Entity (child) | inside its aggregate | Identity by id; no public setters; mutated only via root methods; never referenced from another aggregate (use ids) |
| Value object | `domain/value-object/` | Immutable; validated in constructor/`of(...)`; equality by value; no identity; replace-don't-mutate |
| Domain service | `domain/service/` | Stateless; logic spanning aggregates; pure (no I/O/repos/clock unless injected as domain concept) |
| Domain event | `domain/event/` | Past-tense fact raised by aggregates (§10.1); carries ids + facts, never behavior |
| Specification (optional) | `domain/service/` or `domain/specification/` | Encapsulated predicates reused by repos/handlers (JPA query filters live in Persistence; domain specs are pure predicates) |

**Aggregate design rules**
1. **One aggregate per transaction.** An application service loads one root, calls behavior, commits (JPA transaction). Cross-aggregate consistency is eventual (§10.3/§10.4), never multi-root.
2. **Invariants live on the aggregate.** Behavior methods validate preconditions and raise `DomainException` on violation — invalid state must be unrepresentable through the public API.
3. **No public setters.** Construction only via factory methods (`Post.create(...)`, `Post.rehydrate(...)` for §10.5) or Persistence materialization (private adapters in Persistence).
4. **References by id across aggregates.** `author_id` is an id (owner from JWT, no FK/navigation to a User entity); collections inside one aggregate are owned by the root.
5. **Behavior raises events.** State-changing methods register domain events (§10.1); application services publish after commit (event bus) — aggregates never publish directly.
6. **Ubiquitous language.** Names, methods (`publish()`, `rename()`, `assign_tag()`), and error messages use business vocabulary — same words in API contracts, tests, and docs.

**Value object sketch**

```text
# domain/value-object/slug (sketch — adapt to the language)
Slug: immutable, validated in constructor/factory
  of(raw)        -> slugify(raw), then validate (3..255 chars, slugified form)
  from_existing(v) -> validate(v) as-is
  equals(other)  -> value equality
  Invalid input raises DomainException — never a bare string.
```

**Rich aggregate sketch**

```text
# domain/aggregate/post (sketch — adapt to the language)
Post(AggregateRoot):
  fields: _title, _slug, _summary, _body, _status=DRAFT, _author_id  (all private)
  create(title, slug, summary, body, author_id) -> Post:
    guard_title(title); id = new uuid; status = DRAFT; stamp_created()
    register_event(PostCreated(id, author_id))
  publish(when):
    if status == PUBLISHED: raise DomainException("Post is already published.")
    if body is blank: raise DomainException("Cannot publish a post without a body.")
    status = PUBLISHED; stamp_updated(); register_event(PostPublished(id, author_id, when))
  # rename(...), etc. — each guards invariants, then mutates. Read-only accessors only.
```

**Domain services** — rules no single aggregate owns (tag resolution, slug-uniqueness policy). Pure and synchronous; application services supply loaded aggregates/ids and persist results.

**Where rules live (defense in depth)**

| Rule kind | Home | Example |
|---|---|---|
| Invariants that must ALWAYS hold | Aggregate / value object (raises `DomainException`) | Slug format, cannot publish empty body |
| Cross-aggregate rules | Domain service | Tag resolution/dedup |
| Input shape | Schema validators | Required fields, max lengths — fast feedback at edge |
| Authorization / visibility | View decorators/guards + query handlers | Roles at edge; Admin=all / User=own / Anonymous=published in handlers |
| Persistence constraints | ORM mapping + DB checks + migrations | Column types/lengths, unique indexes, FKs |

Validators mirror aggregate invariants for early errors — the aggregate remains final authority.

**ORM consequences (Persistence layer)**
- Domain stays annotation-free: JPA models live in Persistence adapted to domain ports. Map value objects with explicit converters (e.g. `Slug` ↔ `VARCHAR(255)`) or composite fields.
- Migrations own the schema in prod (auto-create only in tests/dev); explicit column types/lengths in DDL, consistent with value-object validation.
- `DomainException` surfaces through error handlers as 400/409 Problem JSON — never 500.

**Testing the model**
- Unit-test aggregates directly (no mocks): factory guards, behavior happy paths + violations, events raised. Value-object tests per rule.
- Handler tests mock ports and assert orchestration (load → behavior → commit), not domain rules.
- Mirror folders: `tests/unit/domain/`, `tests/unit/value-object/`.

### Application (`{project}_application`) — use cases
- **Commands/queries** are immutable types (`CreatePostCommand`, `GetAllPostsQuery`). Naming: `Create{Aggregate}Command`, `GetAll{Aggregate}Query`, …
- **Handlers** are application services (plain classes, constructor-injected with ports only — no framework web types). Pattern: load aggregate (or factory-create) → invoke behavior → save via repository port → transaction commits → publish raised domain events (§10.1) → map aggregate→response. Queries: read-only query → port query → map. Visibility rules live in query handlers.
- **Validators**: schema validators per command + custom validators for cross-field rules. Executed in views before the handler runs (or in the handler entrypoint).
- **Mappers**: plain functions/classes (Aggregate→Response). Request values feed factories/behavior — aggregates are never mapped into existence.
- **Responses**: DTO types — never return aggregates/models.
- **Shared**: typed errors (`EntityNotFoundError`, `EntityAlreadyExistsError` or your `Result[T]`), error-handler helpers → Problem JSON, helpers (slug logic lives in the `Slug` value object, §3.1).
- **DI/config**: wiring helpers (event bus instance, current-user adapter factory). JWT config lives in API (§4.5) — Application depends only on the `CurrentUserPort`.

### Persistence (`{project}_persistence`) — ORM adapter
- JPA models implementing domain ports via adapters (where domain ≠ mapped class); converters for value objects; explicit column definitions.
- Migrations in `migrations/` (API module or Persistence — pick one owner per service); auto-create only in tests.
- **DI/config**: JPA client/handle, transaction handling. Connection via env (`PGHOST`/`PGPORT`/`PGDATABASE`/`PGUSER`/`PGPASSWORD` or `DATABASE_URL`) with config fallback (§13.5).

### API (`{project}_api`) — HTTP adapter + composition root
- Composition lives in the host bootstrap + modules — see §4. Views, security, and health details in §4.4–§4.5.
- **Views** (one module/router per aggregate): route + auth decorators/guards per view. Body: log → validate → delegate to application service → return JSON. No business logic, no repository/session access.
- AuthN/Z: JWT against an external identity authority; roles (e.g. `ADMIN`/`USER`) enforced via guards/decorators + handler visibility rules. Secrets via env, never committed.

## 6. Recipe: add a new use case (copy this checklist)

For aggregate `X` and operation `DoX` (e.g. `PublishPost`):

1. **Domain** (only if new state/query needed): behavior/invariant on aggregate `X` or a value object (§3.1), method on `XRepository` port (port first), enum if needed. Never add framework/ORM/HTTP types here.
2. **Command/Query**: immutable type `DoXCommand(...)` / `DoXQuery(...)` in `application/x/command|query`.
3. **Response**: DTO type `DoXResponse` in `application/x/response` (never return the aggregate).
4. **Validator**: validator in `application/x/validator` (skip only for parameterless queries).
5. **Mapper**: mapper functions in `application/x/mapper` (Aggregate→Response). Aggregates are built via factories/behavior (§3.1), never mapped into existence.
6. **Handler**: application service in `application/x/handler`; inject ports only; transaction (commit writes, rollback on error); load-or-create aggregate → invoke behavior → save → publish domain events after commit (§10.1).
7. **View action**: thin handler function in the `X` router/module — auth guard/decorator, OpenAPI annotation, delegate → JSON response. No logic.
8. **Persistence**: implement new port method in `persistence/repositories` (queries/projections for reads, converters for value objects); migration if schema changed.
9. **DI**: register new wiring in the owning package's config (§4.5); views/handlers are constructed in the bootstrap/module registration. Never register services in the bootstrap beyond wiring.
10. **Tests**: unit test aggregate (no mocks) + handler (mock ports, assert save/commit/events) + validator tests; integration test via HTTP test client + Testcontainers if HTTP/DB behavior matters. Mirror `tests/unit/...` folders.

Worked example (generic): `CreatePost` = `application/post/command` → `application/post/handler` (factory-creates `Post` with `Slug.of(...)` + owner id from `CurrentUserPort`, resolves tags via domain service (§3.1), saves, publishes events) → validation on the command → mapper Aggregate→Response → `posts` router `create`.

## 7. Cross-cutting concerns

| Concern | Where | How |
|---|---|---|
| Validation | Schema validators on commands | Validated in views before handler runs; invalid → 400 Problem |
| Expected errors | Typed exceptions (`EntityNotFoundError`, …) or your `Result[T]` | Handlers raise/return typed failures; error handlers map to 404/400 |
| Domain invariant violations | Aggregates/value objects raise `DomainException` (§3.1) | Error handlers map to 400 (invalid transition) or 409 (conflict) Problem — never 500 |
| Unexpected errors | Global exception handler + specific handlers | Problem JSON (RFC 7807); validation → 400 (403 if any error is Forbidden), `errors[]` extension |
| AuthN | `api` JWT middleware | Bearer token validation, issuer/audience/secret from config/env |
| AuthZ | Views/guards + query handlers | Guards at edge; data visibility (own vs published vs all) in handlers |
| Current user | `CurrentUserPort` adapter (Application) | JWT claims → user id + roles; Domain port exposes ids/roles only |
| Logging | structured logger | Structured JSON in prod; log at handler edge + startup |
| API versioning/docs | Views + OpenAPI | URI versioning (`/api/v1/...`); OpenAPI spec; health `/health/live` + `/health/ready` (§13.2) |
| Config/secrets | Config + env | `DATABASE_URL`, `PG*`, JWT secret env override files; secret store in prod (§13.5) |
| Transactions | Application services (commit) | One transaction per use case; read-only queries; outbox/saga rows join it (§10) |

## 8. Testing strategy

- **Unit** (`tests/unit/`): JUnit 5 + MockK/Mockito + plain asserts. Domain tests need no mocks (aggregates/value objects directly). Handler tests mock ports, assert results and interactions (save called, events published). Validator tests assert specific violations. Handler tests use the framework test client with mocked services. No DB, no HTTP server for pure unit tests.
- **Integration** (`tests/integration/`): HTTP test client + Testcontainers PostgreSQL and broker where messaging is involved; schema from migrations; database reset per test. Test security via test JWTs (short-lived tokens minted in fixtures). Prefer one shared container per suite over per-class containers.
- **CI**: `ci.yml` runs the test suite (unit + integration) on the packages (keep runtime version aligned with manifests); Docker image via auto-tag → GHCR `latest` + version tags (§13.8, `references/github-actions/ci-cd.yml`).

## 9. Known warts — do not copy blindly into new projects

1. **Legacy anemic models in older code**: pre-existing ORM models used as DTOs with public setters. New aggregates follow §3.1 (rich model); refactor legacy models opportunistically when touched — do not add new anemic models.
2. **Inconsistent not-found handling**: returning `None`/`null` leaking to views vs typed exceptions. New code: typed exceptions (or `Result[T]`) mapped once in error handlers — never null bodies with 200.
3. **Response DTOs flatten types**: dates/enums as `str`/`string` loses type safety. Prefer native date/enum types in responses (serializers handle formatting).
4. **Soft-delete stamp, hard delete**: `deleted_at` set then row removed. Pick one: real soft-delete (query filter) or hard delete.
5. **`CurrentUserPort` leaking JWT claims dict** into Domain. Prefer `user_id` + `has_role(...)` only.
6. **God bootstrap / config with business logic** — keep bootstrap tiny, configs wiring-only (§4).
7. **Auto-create schema in prod** — use migrations + transactional DDL; auto-migrate on boot is unsafe scaled-out (§13.4).
8. **Permissive CORS** and JWT validation shortcuts in dev — tighten for production; secrets via env/secret store only.
9. **Duplicated related-aggregate resolution** across handlers — extract a domain service (§3.1) when adding a third caller.
10. **No pagination** on list endpoints (use limit/offset or cursor params + paged responses), **missing timeouts** on outbound calls — set them everywhere in new code. Server worker timeouts must exceed your longest request (§13.2).

## 10. Event-driven & distributed options — outbox, saga, event sourcing, microservices

The base blueprint (§0–§9) is a synchronous CQRS core. This section contains
**everything needed to implement** domain events/EDA, the transactional outbox,
saga/process-manager, event sourcing, and microservices — first-class options of
the same layering, available from the start. Offer them to the developer with
their trade-offs; implement the ones they select. Each subsection is
self-contained: when to choose it, folder placement, schema, code sketch,
wiring, failure handling, and tests.

**Adoption order (each step builds on the previous):**
domain events (§10.1) → outbox + broker (§10.2) → consumers/EDA (§10.3) →
saga/process-manager (§10.4) → event sourcing (§10.5, only if justified) →
microservices (§10.6). §10.7 is the combined target shape + checklist.

**Which option when (offer these choices to the developer):**

| Need | Offer | Skip when |
|---|---|---|
| Same-service side effects after commit (audit, cache) | §10.1 domain events | — (cheap, always available) |
| Other services must react reliably | §10.2 outbox + §10.3 consumers | Single service, no integration |
| Multi-step workflow with waits/retries/compensation | §10.4 saga (orchestrated) or choreography | Single transaction suffices |
| Audit trail, replay, temporal queries, rebuildable read models | §10.5 event sourcing | "Notify others" only — §10.1–§10.3 cover it |
| Independent deploy/scale/team per bounded context | §10.6 microservices | One team/deployable is enough |

Shared invariants for everything below:
- The application-service transaction remains the single transactional boundary. Outbox rows and saga state changes join that transaction; (in-process) domain-event dispatch happens strictly after it (§10.1) — never publish to a broker inside the transaction.
- Delivery is **at-least-once** end-to-end. Every consumer/handler must be **idempotent** (dedupe by `event_id`/`message_id`); every publisher must tolerate duplicates.
- Events are **immutable contracts**: version them (`event_type` + `schema_version`), never rename/repurpose fields; add new fields as optional, bump version to change meaning.
- Correlation flows everywhere: `correlation_id` (one business operation) + `causation_id` (the event/command that caused this one) on every message.

- **Domain events (§10.1):** aggregates raise past-tense events; handlers publish after commit via a simple in-process bus; listeners idempotent + fast; a failing listener never rolls back.
- **Outbox (§10.2):** outbox table written in the aggregate transaction + relay publisher + broker; publish-then-mark-processed (at-least-once); bounded attempts → dead-letter.
- **Integration events (§10.3):** versioned contracts in a shared contracts package; consumers dedupe via `processed_messages` in the same transaction as their effect.
- **Saga (§10.4):** orchestrated process manager (or choreography) with persisted state, compensations, timeouts, idempotent transitions.
- **Event sourcing (§10.5):** only with a replay/audit requirement — event store as source of truth, rehydration, disposable projections, snapshots, upcasters.
- **Microservices (§10.6):** split per bounded context: DB per service, contracts package, JWT-only auth coupling, strangler migration.

Adoption order: domain events → outbox → consumers → saga → event sourcing (only if justified) → microservices. Full detail in the skill §10.

## 11. Tech stack (reference versions)

- Runtime: JDK 21+, Kotlin 2.x, Spring Boot 3.x (Tomcat threads sized to CPU, §13.2).
- CQRS/events: Spring Modulith events + application services, Bean Validation, data-class DTOs.
- Persistence: SQLAlchemy 2.x (async or sync), PostgreSQL, Alembic migrations.
- API: JWT bearer (Spring Security + Nimbus), OpenAPI (springdoc), CORS, health endpoints (Actuator).
- Auth: JWT bearer, external identity authority (issuer/audience/secret via config), roles such as `ADMIN`/`USER`.
- Tests: JUnit 5, MockK/Mockito, MockMvc, Testcontainers (PostgreSQL, RabbitMQ/Kafka).
- Delivery: multi-stage Dockerfile (eclipse-temurin:21-jre), docker-compose (app + `postgres:16-alpine`), GitHub Actions CI → auto-tag → GHCR image.
- Optional (§10): spring-amqp / spring-kafka · Testcontainers broker modules · PostgreSQL event store (§10.5, no extra service).
- Platform (§13): Kubernetes + Helm/Kustomize · ingress/Gateway API · S3-compatible object storage (AWS S3 in prod; Adobe S3Mock locally) · Terraform or Pulumi · OpenTelemetry + Prometheus/Grafana/Loki (or cloud equivalents) · GitHub Actions → GHCR/registry → GitOps (Argo CD/Flux) or pipeline deploy. Copy-ready manifests: `references/`; runnable proof: `reference-impl/` (see header note).

## 12. Agent checklist (apply on every task in projects using this blueprint)

- [ ] Respect dependency direction (§2); Domain stays dependency-free (no framework/ORM).
- [ ] Keep the host split (§4): bootstrap = process only, config/modules = wiring only, never register layer services inline in views.
- [ ] New use case follows the §6 slice recipe; view stays thin; handler ends writes with commit.
- [ ] New errors are typed exceptions (or `Result[T]`) mapped once in error handlers — never null bodies, never 500 for expected failures.
- [ ] Validation via schema validators + custom validators; unexpected exceptions only via error handlers → Problem JSON.
- [ ] Reads: read-only queries/projections everywhere; writes stamp audit fields via aggregates/repositories.
- [ ] Secrets from env/config only; no connection strings/keys in code.
- [ ] Tests: unit for domain/handler logic; Testcontainers integration for HTTP+DB paths; shared-container pattern.
- [ ] Offer the §10 options (domain events, outbox, EDA consumers, saga, event sourcing, microservices) with trade-offs and implement the developer's selection in the §10.7 adoption order; keep the session transaction as the boundary (outbox/saga rows join it, broker publishing never does).
- [ ] For multi-service systems, apply §13: every service deployable via K8s manifests with probes/HPA/resources, secrets out of git, gateway in front, S3 behind a Domain port, broker/DB operated per §13.4, telemetry + SLO alerts wired, IaC + CI/CD with rollback.

## System & infrastructure (skill §13, condensed)

## 13. System & Infrastructure Blueprint — many microservices, databases, broker, Kubernetes, S3
System invariants:
- **No service reaches another service's database, bucket prefix, or internal queues.** Cross-service facts flow only via §10.2/§10.3 (broker) or versioned synchronous APIs through the gateway (§13.3).
- **Every service is independently deployable and scalable** (§13.2): own image, own manifests, own DB, own migrations, own health/readiness (§4.2).
- **Configuration is environment-injected, secrets are never in git** (§13.5); the same image runs in every environment (12-factor).
- **Every hop is observable**: `correlation_id` (§10) propagates HTTP → handler → outbox → broker → consumer → logs/traces (§13.6).
### 13.11 System checklist (multi-service projects)

- [ ] Topology (§13.1): services, DBs, broker namespaces, buckets — no shared mutable state across services.
- [ ] K8s (§13.2): Deployment/Service/HPA/probes/resources/PDB/NetworkPolicy per service; managed or operator-run stateful infra; graceful shutdown (server drain).
- [ ] Gateway (§13.3): TLS, routing, rate limits, edge CORS, `correlation_id` injection.
- [ ] Data ops (§13.4): PITR backups, PgBouncer, migration jobs (expand/contract), broker DLQ/replay, S3 presigned-URL pattern + lifecycle.
- [ ] Secrets (§13.5): external secret store → K8s Secrets; nothing sensitive in git/images; rotation windows defined.
- [ ] Observability (§13.6): OTel traces/metrics/logs end-to-end, dashboards, SLO alerts with runbooks.
- [ ] IaC (§13.7): Terraform/Pulumi per environment, remote locked state, PR-reviewed plans, local kind/k3d parity.
- [ ] CI/CD (§13.8): build/test/scan/push immutable tags, GitOps or pipeline deploy, migration job, canary/rollback rehearsed.
- [ ] Local dev (§13.9): root compose runs the full system; Testcontainers in CI mirror it.
- [ ] Resilience/security (§13.10): timeouts/retries/circuit breakers, default-deny policies, least-privilege IAM, restore drills.
- [ ] Load testing: k6 smoke/load scripts with SLO thresholds (`references/loadtest/k6-smoke.js`), run nightly in CI.
- [ ] Drills & cost: restore/DLQ-replay/chaos drills rehearsed quarterly, per-service cost tags + budget alerts, multi-region decision documented (`references/drills/runbooks.md`).
