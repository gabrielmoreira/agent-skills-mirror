---
name: rust-layered-cqrs-architecture
description: Generic Rust backend architecture blueprint — layered/ports-and-adapters, robust DDD (rich aggregates, value objects, invariants, domain services), CQRS with a hand-rolled mediator, Repository+UnitOfWork, sqlx over PostgreSQL, JWT auth, Testcontainers, and the main/composition split. Use when scaffolding a new Rust API, adding a feature slice (Command/Query/Handler/Validator/Mapper/Response), wiring main composition, reviewing layer boundaries, or deciding whether to adopt event-sourcing, outbox, saga/process-manager, or microservices.
metadata:
  namespace: rust
  topic: layered-cqrs-architecture
---

# Rust Layered CQRS Architecture Blueprint

> Generic, project-agnostic blueprint for Rust APIs (axum/actix-web,
> Rust 2021 edition, PostgreSQL). Sibling of
> `dotnet-layered-cqrs-architecture`, `java-spring-layered-cqrs-architecture`,
> `java-quarkus-layered-cqrs-architecture`, and
> `python-flask-layered-cqrs-architecture` — same architecture, Rust idioms.
> Replace `{project}` with the target package name everywhere
> (e.g. `{project}-api`, `{project}-application`, `{project}-domain`,
> `{project}-persistence` — Cargo workspace crates `{project}_domain`, …).
> A copy-paste prompt distilled from this skill lives at
> `~/.copilot/prompts/rust-layered-cqrs-architecture.prompt.md` (user-level)
> and `prompts/rust-layered-cqrs-architecture.prompt.md` (repo) —
> keep the two in sync; this file wins on conflict.
>
> **Companion files** (same folder as this SKILL.md): `references/` holds copy-ready
> manifests — `helm-chart/` (§13.2), `k8s/base/` Gateway API + cert-manager (§13.3),
> `terraform/modules/` network/postgres/broker/s3 (§13.7), `otel/` collector +
> OpenTelemetry instrumentation (§13.6), `github-actions/ci-cd.yml` (§13.8), `loadtest/k6-smoke.js`
> and `drills/runbooks.md` (§13.11). `reference-impl/src/` is a runnable minimal
> service (build + tests green, incl. Testcontainers). Prefer copying from
> `references/`/`reference-impl/` over writing manifests from scratch.

## 0. Pattern inventory — what this blueprint includes

| Pattern | Included? | Notes |
|---|---|---|
| Layered Architecture (API → Application → Domain ← Persistence) | ✅ Yes | Packages mirroring §2; see dependency graph |
| Ports & Adapters (hexagonal, pragmatic) | ✅ Partial | Domain defines ports (`PostRepository`, `UnitOfWork`, `CurrentUserPort` traits); Persistence/Application are adapters. Inbound ports are application commands/queries, not handlers. |
| DDD | ✅ Yes (robust) | Rich aggregates with private fields + behavior methods and enforced invariants; value objects (`Slug`, `Email`, `Money`); domain services for cross-aggregate rules; ubiquitous language. Full model in §3.1. |
| CQRS | ✅ Yes (single-model) | Command/query separation with dedicated handlers behind a hand-rolled mediator (no MediatR equivalent ships with Rust). Same sqlx model for read/write by default; read-model split with event sourcing (§10.5). |
| Repository + Unit of Work | ✅ Yes | Repository ports per aggregate root; sqlx transaction as Unit of Work — one transaction per use case, committed by the handler. |
| Event Sourcing | ✅ Yes (available) | Event store as source of truth, aggregate rehydration, projections, snapshots, upcasters. Full implementation in §10.5. |
| Transactional Outbox | ✅ Yes (available) | Outbox table written in the aggregate transaction + relay publisher + broker (RabbitMQ/Kafka via lapin/rdkafka or a thin client). Full implementation in §10.2. |
| Saga / Process Manager | ✅ Yes (available) | Orchestrated process managers and choreography with persisted saga state, compensations, timeouts. Full implementation in §10.4. |
| Microservices | ✅ Yes (available) | Service-per-bounded-context deployment of this same layering: database per service, integration via outbox/events, JWT-only auth coupling. Full implementation in §10.6. |
| Event-Driven Architecture | ✅ Yes (available) | Domain events in-process via a simple event bus (§10.1) plus integration events over a broker with idempotent consumers (§10.3). |
| Testcontainers | ✅ Yes | Shared PostgreSQL container via `testcontainers` (Rust), database reset per test; see §8. |
| Vertical-slice-ish feature folders | ✅ Yes | `command/query/handler/validator/mapper/response` grouped by aggregate inside Application. |
| Kubernetes deployment | ✅ Yes (available) | Per-service Deployment/Service/Ingress(or Gateway API), HPA, probes wired to health endpoints, ConfigMaps/Secrets, Helm or Kustomize. §13.2 + `references/helm-chart/`. Node workers sized to CPU (§13.2). |
| Object storage (S3-compatible) | ✅ Yes (available) | Blob/file storage via a Domain port + S3 adapter (aws-sdk-s3); presigned URLs, bucket-per-service. §13.4. |
| API gateway / ingress | ✅ Yes (available) | Single entry point: routing, TLS termination, rate limiting. §13.3. |
| Observability | ✅ Yes (available) | OpenTelemetry instrumentation, Prometheus metrics, structured logs, SLO alerts. §13.6 + `references/otel/`. |
| Infrastructure as Code | ✅ Yes (available) | Terraform/Pulumi modules for cluster, DBs, broker, buckets, DNS. §13.7. |
| CI/CD delivery | ✅ Yes | Build/test → image → scan → deploy with rollback. §13.8 + `references/github-actions/`. |

**Rule for agents:** event-sourcing, outbox, saga/process-manager, EDA, and
microservices are first-class options of this blueprint (§10) — present them to
the developer as choices with their trade-offs, and implement the ones the
developer selects (in the §10.7 adoption order). Never silently impose or
silently omit them: state which options are in play for the task at hand.

## 1. Principles

1. **Dependencies point inward.** Domain knows nothing (no axum/actix, no sqlx on aggregates — mapping lives in Persistence); Application knows Domain; Persistence knows Domain; API knows Application + Persistence (composition root only).
2. **One use case = one vertical slice.** Command/Query → Handler (application service) → Validator → Mapper → Response, grouped by aggregate. Handlers stay thin: authorize, delegate to application service, map result/error → HTTP.
3. **Handlers orchestrate, aggregates decide, repositories persist.** Business rules and invariants live on aggregates/entities and value objects (§3.1); application services load an aggregate, invoke its behavior, and commit via the transaction — they never reach into private fields or re-implement domain rules. No ORM/HTTP/JWT types leak into Domain/Application contracts (except the current-user port exposing authentication details — known pragmatic leak, see §9).
4. **Fail with typed results/exceptions, validate at the edge, translate once.** Expected failures are typed domain/application errors (`thiserror`) or a `Result<T, E>` you own; `validator` guards input; one error-handling middleware translates everything to RFC 7807 Problem JSON.
5. **Explicit transaction boundary.** Application services own the sqlx transaction (commit at the end of writes, rollback on error); repositories participate in that transaction. Reads use read-only queries/projections and never commit writes.
6. **Real infrastructure in tests.** Integration tests run against real PostgreSQL (and broker) Testcontainers, not SQLite/InMemory substitutes.
7. **Each layer owns its wiring.** The bootstrap (`main.rs`/`app.rs`) only assembles; routers, middleware, and config live in their owning crate (§4).

## 2. Solution & folder structure

```
{project}/                                # project root (Cargo.toml workspace, edition 2021)
├── Cargo.toml                          # workspace + dependencies (edition 2021)
├── Cargo.lock                            # pinned versions
├── docker-compose.yml                    # system-level local dev (§13.9)
├── infra/                                # 🛠️ Platform (§13) — not imported by any package
│   ├── terraform/                        #   cluster, DBs, broker, buckets, DNS, IAM (§13.7)
│   ├── k8s/                              #   base manifests or Helm chart per service (§13.2)
│   └── environments/                     #   dev/staging/prod values (no secrets — §13.5)
├── crates/
│   ├── domain/                           # 💎 Core — ZERO axum/sqlx dependencies
│   │   └── src/
│   │       ├── aggregate/                #   AggregateRoot, Post aggregate (§3.1)
│   │       ├── value_object/             #   Slug, Email, Money — validated, immutable (§3.1)
│   │       ├── service/                  #   domain services: rules spanning aggregates (§3.1)
│   │       ├── event/                    #   domain events raised by aggregates (§10.1)
│   │       ├── enums.rs                  #   e.g. PostStatus { Draft, Published }
│   │       └── port/                     #   Ports (traits): PostRepository, CurrentUserPort, ...
│   ├── application/                      # 🧠 Use cases (CQRS) — depends ONLY on domain
│   │   └── src/
│   │       ├── post/                     #   one folder per aggregate
│   │       │   ├── command.rs            #   CreatePostCommand, PublishPostCommand (structs)
│   │       │   ├── query.rs              #   GetAllPostsQuery, GetFeedQuery
│   │       │   ├── handler.rs            #   application services (one per use case)
│   │       │   ├── validator.rs          #   validator rules per command
│   │       │   ├── mapper.rs             #   Aggregate→Response mappers
│   │       │   └── response.rs           #   DTO structs (never return aggregates)
│   │       ├── config.ts                 #   wiring helpers (event bus, current-user adapter)
│   │       └── shared/                   #   errors, helpers
│   ├── persistence/                      # 🔌 Adapter: sqlx outbound — depends ONLY on domain
│   │   └── src/
│   │       ├── queries.sql               #   sqlx compile-time-checked queries
│   │       ├── repositories.rs           #   adapters implementing domain ports
│   │       ├── config.rs                 #   pool factory wiring
│   │       └── migrations/               #   sqlx migrations (preferred over runtime DDL in prod)
│   └── api/                              # 🚪 Adapter: axum inbound + composition root
│       └── src/
│           ├── main.rs                   #   bootstrap ONLY (see §4.1)
│           ├── app.rs                    #   app factory: middleware + routers (§4.2)
│           ├── config.rs                 #   env config (Dev/Staging/Prod, §4.2)
│           ├── errors.rs                 #   error middleware → Problem JSON (§7)
│           └── routes.rs                 #   routers: one per aggregate (thin)
└── tests/                                # 🧪 cargo test + Testcontainers
    ├── unit/                             #   domain/, handler/, validator/, route/
    └── integration/                      #   tower oneshot + Testcontainers PostgreSQL (+ broker)
```

### Dependency graph (enforced by imports — verify before adding any)

```mermaid
flowchart TD
    API["api<br/>axum adapter + composition root"]
    APP["application<br/>CQRS use cases"]
    DOM["domain<br/>aggregates + ports (no deps)"]
    PER["persistence<br/>sqlx adapter"]
    TST["tests"]
    API --> APP
    API --> PER
    APP --> DOM
    PER --> DOM
    TST --> API
    TST --> APP
    TST --> DOM
    TST --> PER
```

Forbidden: Domain → anything (no `axum`, no `sqlx` on aggregates); Application → Persistence/API/ORM models; Persistence → Application/API; handlers → repositories/pool (application services only).

## 3. Layer responsibilities

### Domain (`crates/domain`) — the core (robust DDD, §3.1)
- `AggregateRoot`: `id: String` (private field + `id()` getter), audit `created_at`/`updated_at`/`deleted_at`, collected domain events (§10.1). Identity assigned by factory functions (`Post::create(...)`), never by setters/constructors called directly.
- **Aggregates** (`aggregate/`): one root per consistency boundary, private fields (`title` + `title()` getter), behavior methods enforcing invariants and raising domain events. Child entities/value objects reachable only through the root. ORM annotations do NOT live here — Persistence maps via separate row types adapted to domain ports (see §3.1 ORM consequences).
- **Value objects** (`value_object/`): immutable structs validated in constructors/factories, equality by value — e.g. `Slug`, `Email`, `Money`, `DateRange`. Primitive obsession is a defect.
- **Domain services** (`service/`): stateless rules spanning aggregates. Pure domain logic — no I/O, no repositories, no axum.
- Ports: Rust traits — `PostRepository`, `CurrentUserPort`, `FileStoragePort` (§13.4), `EventStore` (§10.5), `OutboxWriter` (§10.2). One repository port per aggregate root.
- Full modeling rules and sketches: §3.1.

#### 3.1 Robust DDD modeling (Domain)

The Domain is a rich model, not a data bag. Every rule below is mandatory for new code; handlers and validators complement the model, they never replace it.

**Building blocks**

| Block | Where | Rules |
|---|---|---|
| Aggregate root | `domain/aggregate/` | One per consistency boundary; only entry point for changes; private fields; behavior methods enforce invariants + raise events; repositories load/save roots only |
| Entity (child) | inside its aggregate | Identity by `string` id; no public setters; mutated only via root methods; never referenced from another aggregate (use ids) |
| Value object | `domain/value_object/` | Immutable struct; validated in constructor/`of(...)`; equality by value; no identity; replace-don't-mutate |
| Domain service | `domain/service/` | Stateless; logic spanning aggregates; pure (no I/O/repos/clock unless injected as domain concept) |
| Domain event | `domain/event/` | Past-tense fact raised by aggregates (§10.1); carries ids + facts, never behavior |
| Specification (optional) | `domain/service/` or `domain/specification/` | Encapsulated predicates reused by repos/handlers (ORM query filters live in Persistence; domain specs are pure predicates) |

**Aggregate design rules**
1. **One aggregate per transaction.** An application service loads one root, calls behavior, commits (transaction). Cross-aggregate consistency is eventual (§10.3/§10.4), never multi-root.
2. **Invariants live on the aggregate.** Behavior methods validate preconditions and throw `DomainError` on violation — invalid state must be unrepresentable through the public API.
3. **No public setters.** Construction only via factory functions (`Post::create(...)`, `Post::rehydrate(...)` for §10.5) or Persistence materialization (`Post::from_row(...)` adapters in Persistence).
4. **References by id across aggregates.** `author_id` is a `String` (owner from JWT, no FK/navigation to a User entity); collections inside one aggregate are owned by the root.
5. **Behavior raises events.** State-changing methods register domain events (§10.1); application services publish after commit (event bus) — aggregates never publish directly.
6. **Ubiquitous language.** Names, methods (`publish()`, `rename()`, `assign_tag()`), and error messages use business vocabulary — same words in API contracts, tests, and docs.

**Value object sketch**

```rust
// domain/value_object/slug.rs
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Slug { value: String }

impl Slug {
    pub fn of(raw: &str) -> Result<Self, DomainError> {
        let v = slugify(raw);
        if v.len() < 3 || v.len() > 255 || v != slugify(&v) {
            return Err(DomainError::InvalidSlug(v));
        }
        Ok(Self { value: v })
    }
    pub fn from_existing(value: &str) -> Result<Self, DomainError> { /* validates, no slugify */ }
    pub fn value(&self) -> &str { &self.value }
    pub fn equals(&self, other: &Slug) -> bool { self.value == other.value }
}
impl std::fmt::Display for Slug {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result { write!(f, "{}", self.value) }
}
```

**Rich aggregate sketch**

```rust
// domain/aggregate/post.rs
pub struct Post {
    base: AggregateRoot,
    title: String,
    slug: Option<Slug>,
    summary: String,
    body: String,
    status: PostStatus,
    author_id: Option<String>,
}

impl Post {
    pub fn create(title: &str, slug: Slug, summary: &str, body: &str, author_id: &str)
        -> Result<Self, DomainError>
    {
        Self::guard_title(title)?;
        let mut post = Self {
            base: AggregateRoot::new(Uuid::new_v4().to_string()),
            title: title.to_string(), slug: Some(slug),
            summary: summary.to_string(), body: body.to_string(),
            status: PostStatus::Draft, author_id: Some(author_id.to_string()),
        };
        post.base.stamp_created();
        post.base.register_event(PostCreated { post_id: post.id().to_string(), author_id: author_id.to_string() });
        Ok(post)
    }

    pub fn publish(&mut self, when: DateTime<Utc>) -> Result<(), DomainError> {
        if self.status == PostStatus::Published {
            return Err(DomainError::InvalidTransition("Post is already published.".into()));
        }
        if self.body.trim().is_empty() {
            return Err(DomainError::InvalidTransition("Cannot publish a post without a body.".into()));
        }
        self.status = PostStatus::Published;
        self.base.stamp_updated();
        self.base.register_event(PostPublished { post_id: self.id().to_string(), author_id: self.author_id.clone().unwrap(), date_publish: when });
        Ok(())
    }
    // rename(...), etc. — each guards invariants, then mutates. Read-only getters only.
}
```

**Domain services** — rules no single aggregate owns (tag resolution, slug-uniqueness policy). Pure and synchronous; application services supply loaded aggregates/ids and persist results.

**Where rules live (defense in depth)**

| Rule kind | Home | Example |
|---|---|---|
| Invariants that must ALWAYS hold | Aggregate / value object (returns `DomainError`) | Slug format, cannot publish empty body |
| Cross-aggregate rules | Domain service | Tag resolution/dedup |
| Input shape | `validator` rules | Required fields, max lengths — fast feedback at edge |
| Authorization / visibility | Handler middleware + query handlers | Roles at edge; Admin=all / User=own / Anonymous=published in handlers |
| Persistence constraints | ORM schema + DB checks + migrations | Column types/lengths, unique indexes, FKs |

Validators mirror aggregate invariants for early errors — the aggregate remains final authority.

**ORM consequences (Persistence layer)**
- Domain stays annotation-free: ORM row types live in Persistence (sqlx queries) adapted to domain ports. Map value objects explicitly (`Slug` ↔ `String`) in mappers.
- Migrations own the schema in prod (runtime DDL only in tests/dev); explicit column types/lengths in DDL, consistent with value-object validation.
- `DomainError` surfaces through error middleware as 400/409 Problem JSON — never 500.

**Testing the model**
- Unit-test aggregates directly (no mocks): factory guards, behavior happy paths + violations, events raised. Value-object tests per rule.
- Handler tests mock ports and assert orchestration (load → behavior → commit), not domain rules.
- Mirror folders: `tests/unit/domain/`, `tests/unit/value_object/`.

### Application (`crates/application`) — use cases
- **Commands/queries** are immutable structs (`CreatePostCommand`, `GetAllPostsQuery`). Naming: `Create{Aggregate}Command`, `GetAll{Aggregate}Query`, …
- **Handlers** are application services (plain structs/functions, constructor-injected with ports only — no axum). Pattern: load aggregate (or factory-create) → invoke behavior → save via repository port → transaction commits → publish raised domain events (§10.1) → map aggregate→response. Queries: read-only port query → map. Visibility rules live in query handlers.
- **Validators**: `validator` rules per command + custom checks for cross-field rules. Executed in handlers before the handler runs (or in the handler entrypoint).
- **Mappers**: plain functions (Aggregate→Response). Request values feed factories/behavior — aggregates are never mapped into existence.
- **Responses**: DTO structs — never return aggregates/ORM rows.
- **Shared**: typed errors (`EntityNotFoundError`, `EntityAlreadyExistsError` : `thiserror::Error` or your `Result<T, E>`), error-middleware helpers → Problem JSON, helpers (slug logic lives in the `Slug` value object, §3.1).
- **DI/config** (`config.rs`): wiring helpers (event bus instance, current-user adapter factory). JWT config lives in API (§4.5) — Application depends only on the `CurrentUserPort`.

### Persistence (`crates/persistence`) — sqlx adapter
- sqlx compile-time-checked queries + repository adapters implementing domain ports; value-object mapping explicit in mappers.
- Migrations in `migrations/` (sqlx migrate — pick one owner per service); runtime DDL only in tests.
- **DI/config** (`config.rs`): pool factory (`PgPool`), transaction handling. Connection via env (`DATABASE_URL` or `PGHOST`/`PGPORT`/`PGDATABASE`/`PGUSER`/`PGPASSWORD`) with config fallback (§13.5).

### API (`crates/api`) — axum adapter + composition root
- Composition lives in the bootstrap + app factory — see §4. Handlers, security, and health details in §4.4–§4.5.
- **Handlers** (one router per aggregate): `route(...)`, auth middleware per route (`require_auth` / role checks). Body: log → validate → delegate to application service → `Json(...)`. No business logic, no repository/pool access.
- AuthN/Z: JWT bearer against an external identity authority; roles (e.g. `ADMIN`/`USER`) enforced via middleware + handler visibility rules. Secrets via env, never committed.

## 4. Host & composition root — the `main.rs` / `app.rs` split

The API package is the **composition root**: the only place that knows concrete
layers. Rust boots via the bootstrap; `main.rs` has a strictly limited job,
plus per-crate wiring. Mixing concerns (business logic in `main.rs`, DB access in handlers) is the most common way this blueprint erodes.

```mermaid
flowchart LR
    SERVER["main.rs<br/>HOW the process starts"] -->|"build_app() + serve"| APP["app.rs<br/>WHAT the app contains"]
    APP -->|"per-crate config"| MOD["domain / application / persistence / api configs"]
    SERVER -->|"cargo run --bin api"| PROC["Rust process"]
```

### 4.1 Bootstrap (`main.rs`) — process bootstrap ONLY

Responsibility: *how the process starts*. It must stay tiny — no business logic, no request handling, no DB queries.

| Concern | Reference implementation |
|---|---|
| Entry point | `main()` in `main.rs`; builds config, calls `build_app(config)`, serves |
| Config selection | Load env config (`APP_ENV`) — never hardcode per-environment values in the bootstrap |
| Graceful shutdown | `tokio::signal` (`SIGTERM`/`SIGINT`): stop accepting, drain, close DB/broker clients |
| Coverage | Exclude from coverage — exercised by integration tests |

Rules:
- The bootstrap references **only** config, the app factory, and lifecycle. If you need a repository or pool query here, you are in the wrong file.
- Keep `main.rs` importable without side effects (no serve at import time) so tests can build many apps.
- Do not read business configuration here beyond selecting the config object.

### 4.2 App factory (`build_app`) & routers — registration ONLY (one per concern, in the owning crate)

Responsibility: *what the app contains*. Each package registers its own pieces:

1. **Persistence crate**: pool factory, repositories, migrations. Never registered from API handlers.
2. **Application crate**: mediator/event bus instance, current-user adapter factory, domain-service wiring. Never registers routes.
3. **API crate**: JWT middleware, CORS, health endpoints, OpenAPI, error middleware, routers. Never registers repositories/pools directly in handlers.

```rust
// api/app.rs (sketch — factory only, §4.1)
pub fn build_app(config: AppConfig, deps: Deps) -> Router {
    Router::new()
        .route("/health/live", get(health_live))
        .route("/health/ready", get(health_ready))
        .nest("/api/v1/posts", posts_router(deps))   // thin handlers (§4.4)
        .layer(cors_layer(config.cors))
        .layer(error_middleware)                     // Problem JSON (§7)
}
```

Rules:
- Config objects must not contain business logic — only settings and wiring.
- Environment branching (config per env) belongs in `config.rs`, not scattered through handlers.
- Anything reusable across hosts (tests, workers) must be reachable without the bootstrap: crate configs + `build_app` in tests (§8).

### 4.3 Environment config & externalized settings

Env-based config (`APP_ENV` selects Dev/Staging/Prod objects). Secrets never live in config files (§13.5): datasource/broker/JWT keys come from env vars (`DATABASE_URL`, `PGPASSWORD`, `JWT_SECRET`) or the secret store. The same image runs in every environment; only env differs. Tokio worker sizing is per environment (§13.2).

### 4.4 Handlers (inbound adapter)

- One router per aggregate + shared error middleware for Problem mapping (§7).
- Auth/role middleware per route; OpenAPI annotations document 200/400/401/403/404/500.
- Every handler delegates to an application service; errors always return `Result<_, AppError>` through the error middleware — panics must be caught, never crash the process silently.
- Returning aggregates/ORM rows directly is forbidden — responses are DTO structs (§3).

### 4.5 Layer configuration summary (the actual registration code)

| Config | Package | Registers |
|---|---|---|
| Pool factory + migrations | Persistence | `PgPool`, repositories, migrations |
| Mediator/event bus + current-user factory | Application | Domain-event bus, `CurrentUserPort` adapter wiring, domain-service instances |
| JWT + CORS + health + OpenAPI + error middleware | API | JWT middleware, cors, `/health/*`, OpenAPI, Problem handlers |

## 5. Request lifecycle (trace one call end-to-end)

```mermaid
sequenceDiagram
    participant R as Handler (API)
    participant S as JWT + validation
    participant H as Application service (handler)
    participant RP as Repository port (Persistence)
    participant DB as PostgreSQL
    R->>S: POST /api/v1/posts (JWT + validated command)
    S->>S: validator validation (invalid → 400 Problem, handler never runs)
    S->>H: create(command) (transaction)
    H->>H: factory-create aggregate (invariants enforced, §3.1)
    H->>RP: save(aggregate)
    H->>DB: commit (single transaction)
    H->>H: publish raised domain events (§10.1)
    H-->>R: Response DTO
    R-->>R: 200 / 404 / 400 via error middleware
```

Query path is identical minus writes: read-only query → port query → map → `200`.

## 6. Recipe: add a new use case (copy this checklist)

For aggregate `X` and operation `DoX` (e.g. `PublishPost`):

1. **Domain** (only if new state/query needed): behavior/invariant on aggregate `X` or a value object (§3.1), method on `XRepository` port (port first), enum in `enums.rs` if needed. Never add axum/ORM types here.
2. **Command/Query**: immutable struct `DoXCommand` / `DoXQuery` in `application/x/command.rs|query.rs`.
3. **Response**: DTO struct `DoXResponse` in `application/x/response.rs` (never return the aggregate).
4. **Validator**: `validator` rules in `application/x/validator.rs` (skip only for parameterless queries).
5. **Mapper**: mapper functions in `application/x/mapper.rs` (Aggregate→Response). Aggregates are built via factories/behavior (§3.1), never mapped into existence.
6. **Handler**: application service in `application/x/handler.rs`; inject ports only; transaction (commit writes, rollback on error); load-or-create aggregate → invoke behavior → save → publish domain events after commit (§10.1).
7. **Handler action**: thin handler in `X` router — `route(...)` etc., auth middleware, OpenAPI annotation, delegate → `Json(...)`. No logic.
8. **Persistence**: implement new port method in `persistence/repositories.rs` (queries/projections for reads, value-object mapping); migration if schema changed.
9. **DI**: register new wiring in the owning crate's config (§4.5); handlers are constructed in the bootstrap/app factory. Never register services in `main.rs` beyond bootstrap wiring.
10. **Tests**: unit test aggregate (no mocks) + handler (mock ports, assert save/commit/events) + validator tests; integration test via tower oneshot + Testcontainers if HTTP/DB behavior matters. Mirror `tests/unit/...` folders.

Worked example (generic): `CreatePost` = `application/post/command.rs` → `application/post/handler.rs` (factory-creates `Post` with `Slug::of(...)` + owner id from `CurrentUserPort`, resolves tags via domain service (§3.1), saves, publishes events) → validator validation on the command → mapper Aggregate→Response → `posts` router `create`.

## 7. Cross-cutting concerns

| Concern | Where | How |
|---|---|---|
| Validation | `validator` rules on commands | Validated in handlers before handler runs; invalid → 400 Problem |
| Expected errors | Typed errors (`EntityNotFoundError`, …) or your `Result<T, E>` | Handlers return typed failures; error middleware maps to 404/400 |
| Domain invariant violations | Aggregates/value objects return `DomainError` (§3.1) | Error middleware maps to 400 (invalid transition) or 409 (conflict) Problem — never 500 |
| Unexpected errors | Error middleware + panic catching | Problem JSON (RFC 7807); validation → 400 (403 if any error is Forbidden), `errors[]` extension |
| AuthN | `api` JWT middleware | Bearer token validation, issuer/audience/secret from config/env |
| AuthZ | Handlers + query handlers | Auth middleware + role checks at edge; data visibility (own vs published vs all) in handlers |
| Current user | `CurrentUserPort` adapter (Application) | JWT claims → `user_id: String` + roles; Domain port exposes ids/roles only |
| Logging | `tracing` | Structured JSON in prod; log at handler edge + startup; correlation ID per request |
| API versioning/docs | Handlers + OpenAPI | URI versioning (`/api/v1/...`); OpenAPI spec; health `/health/live` + `/health/ready` (§13.2) |
| Config/secrets | Env config + env vars | `DATABASE_URL`, `PG*`, `JWT_SECRET` env override files; secret store in prod (§13.5) |
| Transactions | Application services (transaction commit) | One transaction per use case; read-only queries for reads; outbox/saga rows join it (§10) |

## 8. Testing strategy

- **Unit** (`tests/unit/`): `cargo test` + plain asserts. Domain tests need no mocks (aggregates/value objects directly). Handler tests mock ports, assert results and interactions (save called, events published). Validator tests assert specific violations. Handler tests use tower oneshot with mocked services. No DB, no HTTP server for pure unit tests.
- **Integration** (`tests/integration/`): tower oneshot + Testcontainers PostgreSQL (`testcontainers`) and broker where messaging is involved; schema from migrations; database reset per test (truncate via pool/`#[tokio::test]` setup). Test security via test JWTs (short-lived tokens minted in fixtures). Prefer one shared container per suite over per-class containers.
- **CI**: `ci.yml` runs `cargo test` (unit + integration) on the crates (keep Rust version aligned with `rust-toolchain.toml`); Docker image via auto-tag → GHCR `latest` + version tags (§13.8, `references/github-actions/ci-cd.yml`).

### 8.1 Tooling, styling & quality gates

Tooling is part of the architecture: it enforces §2 boundaries and §7 rules mechanically. Configure once at scaffold time; never hand-wave in reviews.

| Concern | Standard | Rules |
|---|---|---|
| Linting | `clippy` + `rustfmt` | `clippy -D warnings`; **boundary rules** (crate dependency restrictions) forbid Domain → axum/sqlx, Application → Persistence/API, handlers → repositories/pool (§2) |
| Formatting | `rustfmt` | Single formatter for Rust/JSON/YAML; pre-commit hook on commit; no manual formatting debates |
| Typechecking | `cargo check` strict | `#![deny(warnings)]` in CI; crate paths mirror layers (`domain`, `application`, …) |
| Env validation | `figment`/`config` schema in `api/config.rs` | Parse all env at boot; fail fast with named errors; secrets never imported by client-facing code |
| Coverage gates | `cargo llvm-cov` thresholds | Domain/Application ≥ 80% lines (ratchet up); coverage runs in CI, never as a vanity metric |
| Dependency hygiene | Dependabot/Renovate + `cargo audit` | Weekly updates; audit failures block CI (§13.10) |

## 9. Known warts — do not copy blindly into new projects

1. **Legacy anemic models in older code**: pre-existing ORM-shaped classes used as DTOs with public setters. New aggregates follow §3.1 (rich model); refactor legacy models opportunistically when touched — do not add new anemic models.
2. **Inconsistent not-found handling**: returning `null` leaking to routes vs typed errors. New code: typed errors (or `Result<T, E>`) mapped once in error middleware — never null bodies with 200.
3. **Response DTOs flatten types**: dates/enums as `string` loses type safety. Prefer `Date`/enums in responses (serializers handle formatting).
4. **Soft-delete stamp, hard delete**: `deletedAt` set then row removed. Pick one: real soft-delete (query filter) or hard delete.
5. **`CurrentUserPort` leaking JWT claims** into Domain. Prefer `user_id: String` + `has_role(...)` only.
6. **God `main.rs` / config with business logic** — keep bootstrap tiny, configs wiring-only (§4).
7. **Runtime DDL in prod** — use migrations + transactional DDL; auto-migrate on boot is unsafe scaled-out (§13.4).
8. **Permissive CORS** and JWT validation shortcuts in dev — tighten for production; secrets via env/secret store only.
9. **Duplicated related-aggregate resolution** across handlers — extract a domain service (§3.1) when adding a third caller.
10. **No pagination** on list endpoints (use limit/offset or cursor params + paged responses), **missing timeouts** on outbound calls — set them everywhere in new code (`tokio::time::timeout`). Uncaught panics crashing the process — catch in middleware and return Problem JSON (§4.4).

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

### 10.1 Domain events (in-process) — the prerequisite for everything else

**Trigger:** side effects within the same service (audit, cache invalidation, read-model updates, notifications) that must run after a successful commit.

**Placement:** event types in Domain (`domain/event/`); dispatch in Application via a simple event bus (list of handlers you own — Rust has no built-in mediator); zero new infrastructure.

```rust
// domain/event/post_events.rs
#[derive(Debug, Clone)]
pub struct PostPublished {
    pub post_id: String,
    pub author_id: String,
    pub date_publish: DateTime<Utc>,
    pub event_id: String,
    pub occurred_at: DateTime<Utc>,
    pub correlation_id: String,
}

// domain/aggregate/base.rs — collects events until dispatched
pub struct AggregateRoot {
    id: String,
    domain_events: Vec<Box<dyn Any + Send + Sync>>,
}
impl AggregateRoot {
    pub fn id(&self) -> &str { &self.id }
    pub fn domain_events(&self) -> &[Box<dyn Any + Send + Sync>] { &self.domain_events }
    pub(crate) fn register_event(&mut self, e: impl Any + Send + Sync + 'static) {
        self.domain_events.push(Box::new(e));
    }
    pub fn clear_domain_events(&mut self) { self.domain_events.clear(); }
}

// application/post/handler.rs (sketch)
pub async fn publish(&self, cmd: PublishPostCommand) -> Result<PublishPostResponse, AppError> {
    let mut post = self.posts.get(&cmd.id).await?
        .ok_or_else(|| AppError::NotFound(format!("Post {} not found.", cmd.id)))?;
    post.publish(Utc::now())?; // aggregate raises PostPublished internally
    self.posts.save(&post).await?;
    self.uow.commit().await?;                        // 1. persist first
    for event in post.domain_events() { self.bus.publish(event).await?; } // 2. then dispatch in-process
    post.clear_domain_events();
    Ok(self.mapper.to_response(&post))
}
```

Rules:
- **Dispatch after commit, never before.** If dispatch must be atomic with the write, you need the outbox (§10.2) — in-process publish is best-effort.
- Listeners live in Application (`application/post/listener.rs`), are idempotent + fast (request task). Slow/failable work belongs behind the outbox/broker (§10.2–§10.3) or a task queue (apalis).
- Aggregates raise events from behavior methods (`publish()`, `rename()`), not from setters — aggregates expose behavior only (§3.1).
- A failing listener must not fail the already-committed request: log + swallow (or record for retry), never roll back.

**Tests:** unit-test that the handler raises the expected event and listeners run after commit; integration-test the observable side effect (e.g. audit row written).

### 10.2 Transactional outbox + message broker

**Trigger:** other services/processes must reliably react to changes (integration events), where "DB committed but message lost" is unacceptable.

**Packages:** broker client — `lapin` (RabbitMQ) / `rdkafka` (Kafka) or a thin hand-rolled publisher. Testcontainers modules: `testcontainers` (PostgreSQL + broker containers; still keep one real-broker integration test).

**Schema** (migration in Persistence; table owned by the writing service):

```sql
CREATE TABLE outbox_messages (
    id              uuid PRIMARY KEY,          -- == event_id, dedupe key downstream
    aggregate_type  varchar(255) NOT NULL,     -- e.g. 'Post'
    aggregate_id    uuid NOT NULL,
    event_type      varchar(255) NOT NULL,     -- e.g. 'PostPublished'
    schema_version  int NOT NULL DEFAULT 1,
    payload         jsonb NOT NULL,            -- serialized integration event (contract, §10.3)
    correlation_id  uuid NOT NULL,
    causation_id    uuid NULL,
    occurred_at     timestamptz NOT NULL,
    processed_at    timestamptz NULL,          -- NULL = pending
    attempts        int NOT NULL DEFAULT 0,
    last_error      varchar(2000) NULL
);
CREATE INDEX ix_outbox_pending ON outbox_messages (occurred_at) WHERE processed_at IS NULL;
```

**Placement & code sketch:**

```
crates/domain/port/                        OutboxWriter port (Application depends on this, never on sqlx)
crates/contracts/event/                    integration-event contracts (§10.3) — payload types
crates/persistence/queries.sql             OutboxMessage queries + repository
crates/persistence/relay.rs                OutboxRelay (background loop/publisher)
crates/api/main.rs                         start relay in bootstrap (§4: wiring only)
```

```rust
// domain/port/ports.rs — port (Application depends on this, never on sqlx)
#[async_trait]
pub trait OutboxWriter: Send + Sync {
    async fn enqueue(&self, event: IntegrationEvent, aggregate_id: &str) -> Result<(), AppError>;
}

// persistence/repositories.rs — writes in the SAME transaction
pub struct OutboxRepository<'c> { tx: &'c mut Transaction<'c, Postgres> }
#[async_trait]
impl OutboxWriter for OutboxRepository<'_> {
    async fn enqueue(&self, event: IntegrationEvent, aggregate_id: &str) -> Result<(), AppError> {
        sqlx::query("INSERT INTO outbox_messages …")
            .bind(OutboxMessage::from_event(&event, aggregate_id))
            .execute(&mut **self.tx).await?;
        Ok(())
    }
}

// application handler — enqueue BEFORE commit so both rows land atomically:
self.posts.save(&post).await?;
self.outbox.enqueue(PostPublishedIntegrationEvent::new(...), &post.id()).await?;
self.uow.commit().await?;   // aggregate + outbox row commit together, or not at all

// persistence/relay.rs — background loop, own transaction per poll
pub async fn run(stop: CancellationToken) {
    while !stop.is_cancelled() {
        let _ = pool.begin().await.map(|mut tx| async move {
            for msg in fetch_pending(&mut tx, 50).await? {  // FOR UPDATE SKIP LOCKED
                match publisher.publish(&msg).await {
                    Ok(()) => mark_processed(&mut tx, &msg.id).await?,
                    Err(ex) => record_failure(&mut tx, &msg.id, &ex.to_string()).await?, // backoff
                }
            }
            tx.commit().await
        });
        tokio::select! { _ = stop.cancelled() => break, _ = sleep(poll) => {} }
    }
}
```

Rules:
- The relay runs **outside** request transactions, in its own loop/transaction (or a separate worker process), polling with `FOR UPDATE SKIP LOCKED` (safe with multiple relay instances). Publish-then-mark-processed gives at-least-once: a crash between the two re-publishes — consumers dedupe (§10.3). Never mark before publish.
- Cap `attempts`; after N failures move to a dead-letter state and alert — do not retry forever.
- Payload is the **integration-event contract** (§10.3), not the domain event and not the entity. Serialize explicitly; never serialize ORM rows.
- Start the relay in the bootstrap (§4.5) as a background task or separate worker entrypoint; the relay itself lives in Persistence and depends only on Domain ports + broker client.

**Tests:** Testcontainers with real PostgreSQL + real broker: handler commits → relay publishes → consumer receives exactly-once-effect (dedupe). Failure test: kill publisher mid-batch, assert re-delivery + dedupe. Unit-test `enqueue` mapping.

### 10.3 Integration events & consumers (event-driven architecture)

**Trigger:** services react to each other's facts asynchronously (the EDA half of §10.2).

**Contract rules** (events live in a shared contracts crate — `crates/contracts` referenced by publishers/consumers, or duplicated per service with schema tests; never reference another service's Domain/Application):

```rust
// contracts/event/post_published.rs
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PostPublishedIntegrationEvent {
    pub event_id: String,
    pub correlation_id: String,
    pub causation_id: Option<String>,
    pub occurred_at: DateTime<Utc>,
    pub schema_version: u32,
    pub post_id: String,
    pub author_id: String,
    pub date_publish: DateTime<Utc>,
}
```

- Past-tense names (`PostPublished`, `TagCreated`), immutable, versioned (`schema_version` u32; additive optional fields only within a version).
- Carry ids + facts consumers need; never carry behavior, never leak internal entity shapes. Consumers must tolerate unknown fields and missing optional ones.

**Consumer sketch** (lapin shown; Kafka = same shape with your client):

```rust
// application/post/consumer.rs
pub async fn on_post_published(&self, event: PostPublishedIntegrationEvent) -> Result<(), AppError> {
    let mut tx = self.pool.begin().await?; // ONE transaction: effect + dedupe marker
    if self.processed.already_processed(&mut tx, &event.event_id).await? { return Ok(()); }
    // ... apply effect ...
    self.processed.mark_processed(&mut tx, &event.event_id).await?;
    tx.commit().await?;
    Ok(())
}
```

**Dedupe store schema** (per consuming service, same DB as its aggregates):

```sql
CREATE TABLE processed_messages (
    event_id uuid PRIMARY KEY, processed_at timestamptz NOT NULL, consumer varchar(255) NOT NULL
);
```

Rules:
- Consumer effect + dedupe marker commit in **one transaction** — that is what makes at-least-once delivery effectively-once.
- Consumers are idempotent even beyond dedupe (upserts, natural-key checks): redelivery after dedupe-row loss must still be safe.
- Ordering: assume **no global order**; design effects to be order-tolerant or sequence per aggregate (`aggregate_id` + monotonic `sequence`/version check).
- Poison messages: bounded retries with backoff → dead-letter queue + alert; never infinite redelivery. Log `event_id`/`correlation_id` on every consume.
- In-process events (§10.1) stay for same-service reactions; integration events (§10.3) are only for cross-service facts. Do not publish domain events directly to the broker.

**Tests:** consumer unit tests (duplicate delivery = no-op; out-of-order safe); Testcontainers broker integration test (publish → consume → assert effect once); contract tests pinning serialized payload shape per `schema_version`.

### 10.4 Saga / process manager

**Trigger:** a business workflow spans aggregates/services with multiple steps, waiting states, timeouts, or compensations (e.g. publish → notify → index → archive). Two styles — pick per workflow:

| Style | Owner | Use when |
|---|---|---|
| **Orchestration (process manager)** | One service owns saga state, sends commands, reacts to replies/events, enforces timeouts | Workflow needs a clear owner, visibility, and compensation sequencing |
| **Choreography** | Each service reacts to events (§10.3), no central state | Simple linear flows, few participants, no compensation complexity |

**Orchestrated process-manager sketch** (hand-rolled state machine over your broker + a saga table):

```
crates/application/post/saga.rs             process manager (state machine)
crates/application/post/saga_data.rs        persisted state (ORM model in Persistence)
crates/persistence/repositories.rs          SagaRepository
```

```rust
// application/post/saga.rs (sketch)
pub struct PublishPostSagaData {
    pub correlation_id: String, // == post_id (natural correlation)
    pub current_state: SagaState, // Started | AwaitingIndexing | Completed | Faulted
    pub post_id: String,
    pub retry_count: u32,
    pub deadline: Option<DateTime<Utc>>,
    pub version: i64, // optimistic concurrency
}

pub struct PublishPostSaga { repo: SagaRepository, commands: CommandSender }
impl PublishPostSaga {
    pub async fn on_publish_requested(&self, event: PublishRequested) -> Result<(), AppError> {
        let mut saga = self.repo.get_or_create(&event.post_id).await?;
        if saga.current_state == SagaState::Started {
            saga.awaiting_indexing();
            self.commands.send(IndexPostCommand { post_id: saga.post_id.clone() }).await?; // via outbox/broker
        }
        self.repo.save(&saga).await // + outbox in same transaction
    }
    // on_post_indexed: AwaitingIndexing -> Completed
    // on_indexing_failed: retry < 3 ? resend : faulted + compensate
    // enforce_timeouts: scheduled sweep: deadline passed -> Faulted + compensate
}
```

Rules:
- **Saga state is persisted** in the owning service's DB, updated in the same transaction as any outbox command it emits. Saga handlers are idempotent (duplicate events = no-op transitions) and concurrency-safe (optimistic `version` column; retry on conflict).
- **Commands, not events, between saga steps** (`IndexPostCommand`); **events** report facts back (`PostIndexed`). Compensations are explicit reverse commands (`UnindexPost`) — design them before the happy path.
- **Timeouts are first-class**: store `deadline`, schedule a timeout check (scheduled sweep or broker delayed delivery), transition to `Faulted` + compensate on expiry.
- Choreography alternative: no saga class — each step is a §10.3 consumer reacting to the previous event and publishing the next. Acceptable only while the flow stays linear and compensation-free; migrate to orchestration when it grows.
- Never hold a DB transaction open across saga steps; each step is its own commit.

**Tests:** state-machine unit tests (every `(state,event)` pair incl. duplicates and timeouts); Testcontainers integration test driving the full flow with a fake participant; compensation test (failure at step N undoes steps < N).

### 10.5 Event sourcing

**Trigger (only):** audit/replay/projection-rebuild is a core requirement (regulatory audit, temporal queries, rebuilding read models). Highest cost in this section — schema/versioning discipline is forever. If you only need "notify others" or "audit log", use §10.1–§10.3 instead.

**What changes:** the event store becomes the source of truth; aggregates are rehydrated by replaying their events; current-state tables become **projections** (read models) built by event handlers. CQRS read/write split (§0) becomes mandatory.

**Schema** (PostgreSQL event store — one table, append-only):

```sql
CREATE TABLE events (
    stream_id    varchar(255) NOT NULL,       -- aggregate id, e.g. post UUID as string
    stream_type  varchar(255) NOT NULL,       -- e.g. 'Post'
    version      bigint NOT NULL,             -- per-stream sequence, optimistic concurrency
    event_type   varchar(255) NOT NULL,       -- e.g. 'PostPublished'
    schema_version int NOT NULL DEFAULT 1,
    payload      jsonb NOT NULL,
    metadata     jsonb NOT NULL DEFAULT '{}', -- correlation/causation/user
    created_at   timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (stream_id, version)          -- concurrent append with stale version fails here
);
CREATE INDEX ix_events_global ON events (created_at, stream_id, version); -- replay/projections
```

**Placement & code sketch:**

```
crates/domain/event/                        domain events (now the persisted truth)
crates/domain/port/ports.rs                 EventStore trait: append / load / read_all
crates/persistence/eventstore.rs            sqlx EventStore adapter + EventRecord mapping
crates/application/projection/              read-model builders (event → query tables)
crates/application/post/handler.rs          load aggregate → apply → append (expected version)
```

```rust
// domain/port/ports.rs
#[async_trait]
pub trait EventStore: Send + Sync {
    async fn append(&self, stream_id: &str, stream_type: &str, expected_version: i64, events: &[Box<dyn Any + Send + Sync>]) -> Result<(), AppError>;
    async fn load(&self, stream_id: &str) -> Result<Vec<Box<dyn Any + Send + Sync>>, AppError>;
    async fn read_all(&self, from_version: i64) -> Result<Vec<Box<dyn Any + Send + Sync>>, AppError>; // projections/replay
}

// domain/aggregate/post.rs — event-sourced aggregate (sketch)
impl Post {
    pub fn publish(&mut self, when: DateTime<Utc>) -> Result<(), DomainError> {
        self.apply(PostPublished { post_id: self.id().to_string(), author_id: self.author_id.clone().unwrap(), date_publish: when })
    }
    fn apply(&mut self, event: impl Any + Send + Sync + 'static) -> Result<(), DomainError> {
        if event.downcast_ref::<PostPublished>().is_some() { self.status = PostStatus::Published; }
        self.version += 1;
        self.base.register_event(event);
        Ok(())
    }
    fn when(&mut self, event: Box<dyn Any + Send + Sync>) { let _ = self.apply_boxed(event); } // private: only rehydrate replays
    pub fn rehydrate(history: Vec<Box<dyn Any + Send + Sync>>) -> Self {
        let mut post = Self::empty();
        for e in history { post.when(e); }
        post.clear_domain_events();
        post
    }
}

// application handler — optimistic concurrency via expected_version:
let history = self.events.load(&post_id).await?;
let mut post = Post::rehydrate(history);
post.publish(Utc::now())?;
self.events.append(&post_id, "Post", post.version() - post.domain_events().len() as i64, post.domain_events()).await?;
// error on concurrent write → map to 409 Conflict
```

Rules:
- **Append is atomic + concurrency-checked**: `(stream_id, version)` PK + expected-version check; conflicts surface as 409 Conflict, never silent overwrite.
- **Upcasting, not rewriting**: old payloads stay; readers upcast `schema_version N → N+1` on load. Never edit stored events.
- **Snapshots** when streams grow long: persist aggregate state at version V, replay only `> V`. Snapshot table is a cache — events remain truth.

- **Projections are disposable**: query handlers read projection tables (§3 repositories now read projections, not aggregates); rebuild = replay `read_all(0)` into fresh tables. Projection handlers are §10.3-style idempotent consumers of the store's own events (checkpoint per projection).
- Publishing integration events from an event-sourced aggregate still goes through the outbox (§10.2): append events + outbox row in one transaction (same pool), relay publishes after.
- Migration path from §3 state: dual-write period (save state + append events), backfill events from current rows, cut reads to projections, then drop state tables.

**Tests:** aggregate replay tests (given history → expected state); concurrency test (two writers, one wins, other gets conflict); projection rebuild test (delete projection tables → replay → identical query results); upcaster tests per version.

### 10.6 Microservices

**Trigger:** independent deploy/scale/team ownership per bounded context — not "the monolith feels big". Splitting is an organizational decision with a distributed-systems price; the layering (§2–§4) is reused unchanged per service.

**Split rules:**
- **Seam = bounded context / aggregate cluster**, never technical layers. Natural seams: content (`Post`/`Tag`) vs Identity (already external via JWT); `Post` and `Tag` usually stay together (same context).
- **Database per service**: no shared DB, no cross-service joins/FKs. Cross-service reads go through APIs or locally-replicated projections fed by §10.3 events.
- **Integration only via §10.2/§10.3** (outbox + integration events) for facts, synchronous APIs only for queries that need immediate answers (with timeouts, circuit breaking, and a fallback). Never distributed transactions (no 2PC/XA).
- **Each service is a full §2 solution**: own domain/application/persistence/api/tests packages, own migrations, own CI/CD, own health/readiness endpoints (§4.2). Shared code limited to a small `contracts` package (§10.3) — never share Domain/Application.
- **Auth stays token-based**: services validate JWTs from the same external identity authority (§3); no service calls another to "check the token". Propagate `correlation_id` in headers/messages across every hop.
- **Strangler migration**: extract one context at a time behind the gateway/API facade; dual-publish events during cutover; keep the monolith's handlers as consumers of the extracted service's events until reads/writes fully move.

**Per-service target shape** (identical to §2, plus messaging):

```
{service}-domain/          aggregates, domain events (§10.1), ports
{service}-application/     CQRS handlers, projections (§10.5), sagas (§10.4), consumers (§10.3)
{service}-persistence/     ORM adapter, outbox (§10.2), event store (§10.5), saga store (§10.4)
{service}-api/             bootstrap/app factory (§4) + relay task/worker + consumers
{service}-contracts/       integration events only (§10.3) — omit while single-service
tests/                     unit + Testcontainers (Postgres + broker) (§8)
```

**Infrastructure:** see §13 (System & Infrastructure Blueprint) — K8s manifests (`references/helm-chart/`), gateway/ingress, S3-compatible storage, broker operations, observability, IaC, and CI/CD for the multi-service system. docker-compose per service for local dev; compose the full system only at the repo/system level (§13.9).

**Tests:** per-service suites as in §8/§10.1–§10.5, plus consumer-driven contract tests between publisher and consumer services (payload shape per `schema_version`).

### 10.7 Combined target shape & adoption checklist

```
Service/
  domain/         aggregates + behavior, domain events (§10.1), ports (EventStore §10.5)
  application/    commands/queries + handlers, projections (§10.5), process managers (§10.4),
                  event consumers (§10.3), OutboxWriter port (§10.2)
  persistence/    ORM adapter, outbox + relay (§10.2), event store (§10.5), saga store (§10.4),
                  processed-messages dedupe (§10.3)
  api/            bootstrap/app factory (§4), relay task/worker + consumers, thin handlers (§4.4)
  contracts/      integration events only (§10.3) — omit while single-service
  tests/          unit + Testcontainers: Postgres always, broker when messaging (§8)
```

Adoption checklist (in order; stop at the step your need actually requires):
- [ ] §10.1 Domain events raised by aggregates, published after commit, listeners idempotent.
- [ ] §10.2 Outbox table + writer port + relay publisher + broker client; aggregate+outbox atomic.
- [ ] §10.3 Versioned integration-event contracts; consumers dedupe via `processed_messages` in the same transaction as their effect.
- [ ] §10.4 Saga/process-manager (or choreography) with persisted state, compensations, timeouts, idempotent transitions.
- [ ] §10.5 Event store + rehydration + projections + snapshots + upcasters — only with a replay/audit requirement.
- [ ] §10.6 Service split per bounded context: DB per service, Contracts package, JWT-only auth coupling, strangler migration.
- [ ] Every hop propagates `correlation_id`/`causation_id`; every consumer tolerates duplicates and out-of-order delivery; dead-letter + alerting on poison messages.

## 11. Tech stack (reference versions)

- Runtime: Rust 2021 edition, axum (or actix-web), `tracing` logging.
- CQRS/events: hand-rolled mediator + event bus (or your mediator), `validator` rules, DTO structs.
- Persistence: sqlx, PostgreSQL, sqlx migrations.
- API: JWT bearer middleware, OpenAPI (utoipa/aide), cors, health endpoints.
- Auth: JWT bearer, external identity authority (issuer/audience/secret via config), roles such as `ADMIN`/`USER`.
- Tests: `cargo test`, tower oneshot, Testcontainers (PostgreSQL, RabbitMQ/Kafka).
- Delivery: multi-stage Dockerfile (rust:1-alpine → distroless/cc), docker-compose (app + `postgres:16-alpine`), GitHub Actions CI → auto-tag → GHCR image.
- Optional (§10): `lapin` / `rdkafka` · Testcontainers broker modules · PostgreSQL event store (§10.5, no extra service).
- Platform (§13): Kubernetes + Helm/Kustomize · ingress/Gateway API · S3-compatible object storage (AWS S3 in prod; Adobe S3Mock locally) · Terraform or Pulumi · OpenTelemetry + Prometheus/Grafana/Loki (or cloud equivalents) · GitHub Actions → GHCR/registry → GitOps (Argo CD/Flux) or pipeline deploy. Copy-ready manifests: `references/`; runnable proof: `reference-impl/` (see header note).

## 12. Agent checklist (apply on every task in projects using this blueprint)

- [ ] Respect dependency direction (§2); Domain stays dependency-free (no axum/sqlx).
- [ ] Keep the host split (§4): bootstrap = process only, app factory/routers = wiring only, never register layer services inline in handlers.
- [ ] New use case follows the §6 slice recipe; handler stays thin; handler ends writes with transaction commit.
- [ ] New errors are typed errors (or `Result<T, E>`) mapped once in error middleware — never null bodies, never 500 for expected failures.
- [ ] Validation via `validator` + custom checks; unexpected errors only via error middleware → Problem JSON.
- [ ] Reads: read-only queries/projections everywhere; writes stamp audit fields via aggregates/repositories.
- [ ] Secrets from env/config only; no connection strings/keys in code.
- [ ] Tests: unit for domain/handler logic; Testcontainers integration for HTTP+DB paths; shared-container pattern.
- [ ] Offer the §10 options (domain events, outbox, EDA consumers, saga, event sourcing, microservices) with trade-offs and implement the developer's selection in the §10.7 adoption order; keep the transaction as the boundary (outbox/saga rows join it, broker publishing never does).
- [ ] For multi-service systems, apply §13: every service deployable via K8s manifests with probes/HPA/resources, secrets out of git, gateway in front, S3 behind a Domain port, broker/DB operated per §13.4, telemetry + SLO alerts wired, IaC + CI/CD with rollback.

## 13. System & Infrastructure Blueprint — many microservices, databases, broker, Kubernetes, S3

§0–§12 define how one service is built. This section defines how a **complete system** of many such services is run: topology, Kubernetes deployment, gateway, data/broker/storage operations, secrets, observability, IaC, CI/CD, resilience, security, and local development. It applies when the developer selects the microservices option (§10.6); a single-service deployment uses only §13.8 (CI/CD) and §13.9 (local compose) subsets.

**Reference topology**

```mermaid
flowchart TD
    CLIENT["Clients / browsers"] --> GW["API Gateway / Ingress<br/>TLS · routing · rate limit · auth pass-through"]
    GW --> SVC1["Service A<br/>Rust · axum · sqlx"]
    GW --> SVC2["Service B<br/>Rust · axum · sqlx"]
    SVC1 --> DBA[("PostgreSQL A<br/>state + outbox + saga")]
    SVC2 --> DBB[("PostgreSQL B<br/>state + outbox + saga")]
    SVC1 --> BRK{{"Message broker<br/>RabbitMQ / Kafka / Service Bus"}}
    SVC2 --> BRK
    SVC1 --> S3[("S3-compatible storage<br/>bucket per service")]
    SVC2 --> S3
    SVC1 -.-> IDP["External identity provider<br/>JWT issuer (validated locally, §3)"]
    SVC2 -.-> IDP
    OBS["Observability<br/>OTel collector → traces · metrics · logs"] -.-> SVC1
    OBS -.-> SVC2
```

System invariants:
- **No service reaches another service's database, bucket prefix, or internal queues.** Cross-service facts flow only via §10.2/§10.3 (broker) or versioned synchronous APIs through the gateway (§13.3).
- **Every service is independently deployable and scalable** (§13.2): own image, own manifests, own DB, own migrations, own health/readiness (§4.2).
- **Configuration is environment-injected, secrets are never in git** (§13.5); the same image runs in every environment (12-factor).
- **Every hop is observable**: `correlation_id` (§10) propagates HTTP → handler → outbox → broker → consumer → logs/traces (§13.6).

### 13.1 Repository & environment layout

```
system-root/
├── services/
│   ├── service-a/            # full §2 solution (domain/application/persistence/api/tests/contracts)
│   └── service-b/            # ...
├── infra/
│   ├── terraform/            # §13.7 — cluster, DBs, broker, buckets, DNS, IAM
│   ├── k8s/
│   │   ├── base/             # shared: namespace, gateway, cert-manager, observability (§13.2–§13.3, §13.6)
│   │   └── services/
│   │       ├── service-a/        # Deployment/Service/HPA/Ingress-or-HTTPRoute per service
│   │       └── service-b/
│   └── environments/         # dev/staging/prod values (non-secret)
├── .github/workflows/        # per-service CI + system CD (§13.8)
└── docker-compose.yml        # §13.9 — full local system (gateway optional locally)
```

Environments: `dev` → `staging` → `prod`, promoted by image tag (§13.8), never by rebuilding. Each environment gets its own namespace(s), databases, broker vhost/topic namespace, and bucket prefixes — no shared mutable state between envs.

### 13.2 Kubernetes deployment (per service)

Package with **Helm** (one chart, per-service values — `references/helm-chart/`) or **Kustomize** (base + overlays). Required objects per service:

| Object | Rules |
|---|---|
| `Deployment` | Image from registry by immutable tag (§13.8); `replicas` ≥ 2 in prod; resource `requests`/`limits` (CPU/memory) always set; run as non-root; rolling update strategy. Rust: Tokio multi-thread runtime per process — scale replicas to CPU, size memory limits to working set + headroom. |
| Probes | `livenessProbe` → `/health/live`; `readinessProbe` → `/health/ready` so unready pods leave rotation without being killed |
| `Service` | `ClusterIP` internally; headless only for stateful sets you operate yourself |
| `HorizontalPodAutoscaler` | CPU/memory (or custom metrics) with sane min/max; scale-to-zero only for non-critical dev services |
| `Ingress` or `HTTPRoute` | Only via the gateway (§13.3); per-service host/path rules in the service's values |
| `ConfigMap` | Non-secret config (authority URL, audiences, bucket names, broker endpoints) — mounted or env-injected |
| `Secret` | DB passwords, broker credentials, signing keys — injected by external-secrets/CSI from the secret store (§13.5), never committed |
| `PodDisruptionBudget` | Min available during voluntary disruptions (node drains/upgrades) |
| NetworkPolicy | Default-deny; allow only gateway→service, service→own DB/broker/storage, service→broker peers |

Stateful infrastructure (PostgreSQL, broker) — two supported modes:
1. **Managed** (preferred): cloud RDS/Cloud SQL, Amazon MQ/MSK, Azure Service Bus, etc., provisioned by §13.7 Terraform. K8s only runs stateless services.
2. **In-cluster**: StatefulSets via operators (CloudNativePG for PostgreSQL, RabbitMQ/Kafka operators) with persistent volumes, automated backups (§13.4), and PodDisruptionBudgets. Acceptable for dev/small prod; you own upgrades.

Graceful shutdown: `tokio::signal` on `SIGTERM` (stop accepting, drain in-flight requests, finish outbox relay batches (§10.2), close clients, then exit). `terminationGracePeriodSeconds` must exceed your longest request + relay poll.

### 13.3 API gateway / ingress

One entry point (cloud ALB/API Gateway, NGINX/Traefik ingress, or Gateway API with Envoy/Istio — manifests in `references/k8s/base/`) responsible for: TLS termination (cert-manager/ACME or cloud certs), host/path routing to services, request size limits, rate limiting per client/IP, and CORS at the edge (single policy, not per-service permissive CORS).

Auth at the gateway is **pass-through validation only where cheap** (token presence/expiry); authoritative JWT validation stays in each service (§3) so services remain safe when called directly inside the cluster. Forward `Authorization`, `X-Correlation-Id` (generate at edge if absent), and the original `X-Api-Version` untouched. Gateway emits access logs + metrics into §13.6. Internal service-to-service calls bypass the gateway (ClusterIP + mTLS if a service mesh is adopted) but still propagate `correlation_id`.

### 13.4 Data, broker & object-storage operations

**Databases (PostgreSQL per service, §10.6):** managed or operator-run (§13.2); automated backups + point-in-time recovery; connection pooling (PgBouncer or managed proxy; sqlx pool sized to `replicas × pool`); migrations run as a **release job** before rollout (§9.7 — never auto-migrate from every replica); expand/contract schema changes (additive first, remove later) so old/new versions coexist during deploys.

**Message broker (one org-wide choice):** RabbitMQ (task/event routing, DLQs), Kafka (event streaming, replay, high throughput), or Azure Service Bus (managed queues/topics). Operate per §10.2/§10.3 contracts: exchanges/topics per service namespace, DLQs with alerting + replay tooling, retention sized to consumer lag, schema discipline via `schema_version` (§10.3) — a schema registry (Apicurio/Confluent) is optional; the versioned contracts + consumer-driven contract tests (§8) are mandatory.

**Object storage (S3-compatible):** AWS S3 in prod; Adobe S3Mock locally (§13.9) and optionally in-cluster for dev. Rules:
- **Port + adapter:** Domain defines `FileStoragePort` (put/get/delete/presign); Persistence/Infrastructure implements it over S3 (aws-sdk-s3). Application never references the SDK directly.
- **Bucket per service** (or strict prefix per service with bucket policies denying cross-service access); versioning + lifecycle rules (expire temp/orphan objects, transition cold data); server-side encryption at rest.
- **Access pattern:** services store metadata (key, content-type, owner) in their own DB (§10.2 outbox can announce `FileStored`); clients upload/download via **presigned URLs** minted by the owning service (short expiry) — bytes never proxy through the API. Validate content-type/size server-side on completion events.
- **Backups/DR:** bucket replication or cross-region backup per data criticality; DB PITR + broker retention are the recovery levers — document RPO/RTO per service.

### 13.5 Configuration & secrets

- **Non-secret config:** env config objects + K8s `ConfigMap`/env overrides (§4.5 configs read env — env vars win). Connection strings: prefer discrete env vars (`PGHOST`, `PGPORT`, … §3 Persistence) injected per environment over one opaque string.
- **Secrets:** cloud secret manager (AWS Secrets Manager, Azure Key Vault, GCP Secret Manager) or Vault, delivered via external-secrets operator / CSI driver into K8s `Secret`s. Signing keys (`JWT_SECRET`), DB/broker passwords, and registry credentials live ONLY there. Rotation: dual-key windows for JWT signing; DB password rotation coordinated with pooler reload.
- **Never** commit secrets, sample keys in dev settings (§9.8), or bake them into images. CI scans for accidental secrets (gitleaks/trufflehog) on every PR.

### 13.6 Observability (traces, metrics, logs, SLOs)

- **Tracing:** OpenTelemetry SDK in each service (`opentelemetry` + sqlx/HTTP instrumentation, `references/otel/service-telemetry.rs`); export to an OTel Collector (`references/otel/collector-config.yaml`) → Tempo/Jaeger (traces) — `correlation_id` (§10) is the trace context carrier across HTTP headers, handlers, outbox payloads, and consumers.
- **Metrics:** Prometheus-compatible `/metrics` (prometheus or OTel metrics): RED per endpoint (rate/errors/duration), outbox pending count + oldest age (§10.2), consumer lag + DLQ depth (§10.3), saga stuck-age (§10.4), DB pool saturation, runtime metrics (tasks, memory). Dashboards per service (golden signals).
- **Logs:** structured JSON (`tracing`) → Loki/Elastic/CloudWatch; every log line carries `correlation_id`, service, version; no PII/secrets in logs.
- **SLOs & alerts:** per-service availability/latency SLOs with error-budget alerts (page on burn rate, ticket on slow burn); alerts on DLQ growth, outbox age breach, HPA saturation, probe failures, backup failures. Runbooks linked from every alert. Health endpoints (§4.2) feed both K8s probes and uptime checks.

### 13.7 Infrastructure as Code (Terraform / Pulumi)

Everything in §13.2–§13.5 is provisioned by code, per environment (modules in `references/terraform/modules/`):
- **Modules:** network/VPC, K8s cluster (EKS/AKS/GKE or k3d/kind for local), managed Postgres per service, broker (managed or operator values), S3 buckets + policies + lifecycle (§13.4), DNS + certificates, IAM roles per service (least privilege: own DB, own bucket, own broker namespace), secret-manager entries.
- **State:** remote backend with locking (S3+DynamoDB, GCS, or Terraform Cloud); state per environment; PR plans reviewed like code; `apply` only from CI on merge.
- **Local parity:** `kind`/`k3d` + S3Mock + in-cluster or compose Postgres/broker (§13.9) mirror prod shapes (same images, same manifests) — no "works on compose, breaks on K8s" drift. Pin provider/chart versions; upgrade deliberately.

### 13.8 CI/CD & release strategy

Per-service pipeline (GitHub Actions or equivalent — `references/github-actions/ci-cd.yml`), triggered on merge to main:
1. **CI:** `cargo test` (unit + Testcontainers integration + contract tests) → Docker image (multi-stage rust:1-alpine, §2) → image scan (Trivy/Grype) → push to registry (GHCR/ECR/ACR) tagged with immutable version (git SHA + semver from `Cargo.toml`, §8 auto-tag pattern).
2. **CD:** update the environment's Helm/Kustomize values (or GitOps repo) to the new tag → Argo CD/Flux (or pipeline `kubectl apply`/`helm upgrade`) syncs → **migration job** runs (§13.4 expand/contract) → rolling rollout with readiness gates (§13.2).
3. **Promotion:** dev → staging → prod by re-tagging the SAME image; prod requires manual approval (or progressive delivery: canary/Argo Rollouts with metric gates from §13.6, automatic rollback on SLO burn).
4. **Rollback:** redeploy previous tag (manifests are declarative — rollback = previous values); DB rollback only via backward-compatible migrations (§13.4), never by restoring dumps in prod without a rehearsed runbook.

Preview environments (per-PR namespaces with ephemeral DB/broker/bucket) are recommended for services with heavy integration surfaces.

### 13.9 Local development (full system)

`docker-compose.yml` at the system root (§13.1) runs: gateway (optional locally — direct service ports are fine), each service (built from its Dockerfile), one PostgreSQL per service (or one instance, separate databases), the broker (RabbitMQ/Kafka container), S3Mock (S3-compatible mock, §13.4), and optionally the identity provider stub. Per-service compose files may exist for isolated work; the root compose is the source of truth for "run the whole system". Testcontainers (§8) remain the test-time equivalent — same images, no compose needed in CI.

### 13.10 Resilience & security baseline (all services)

- **Resilience:** timeouts on every outbound call (`tokio::time::timeout` for HTTP, DB, broker publish); bounded retries with jittered backoff (never retry non-idempotent writes without §10.3 dedupe/keys); circuit breaking for synchronous service-to-service calls (§10.6); bulkheads (separate pools/tasks for relay vs request paths); load shedding at the gateway (§13.3) before saturation.
- **Security:** TLS everywhere (gateway terminates external; internal mTLS via mesh or cert-manager if required); least-privilege IAM per service (§13.7); NetworkPolicies default-deny (§13.2); image scanning + SBOM in CI (§13.8); dependency scanning (Dependabot/Renovate); audit logging of authZ denials; PII classification per service with encryption at rest (DB, buckets, broker).
- **Data protection:** backups tested by restore drills (§13.4); retention/GDPR deletion flows per service (event-sourced services: crypto-shredding or tombstone events, §10.5); DLQ payloads treated as sensitive data.

### 13.11 System checklist (multi-service projects)

- [ ] Topology (§13.1): services, DBs, broker namespaces, buckets — no shared mutable state across services.
- [ ] K8s (§13.2): Deployment/Service/HPA/probes/resources/PDB/NetworkPolicy per service; managed or operator-run stateful infra; graceful shutdown (signal drain).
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
