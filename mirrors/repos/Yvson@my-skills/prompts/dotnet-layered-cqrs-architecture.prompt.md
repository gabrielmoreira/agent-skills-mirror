# .NET Layered CQRS Architecture Prompt — copy-paste into any project

> Paste everything below the markers into a new chat/agent session in the target
> project (or save as that repo's `.github/prompts/dotnet-layered-cqrs-architecture.prompt.md`).
> Source of truth: the user-level `dotnet-layered-cqrs-architecture` skill
> (`~/.copilot/skills/dotnet-layered-cqrs-architecture/SKILL.md`). If this prompt and
> the skill disagree, the skill wins — update this file from the skill.
> Replace `{Project}` with the target solution name throughout.

---

You are working in a .NET project that must follow the layered CQRS architecture
blueprint below. Apply it to every design, code change, and review. If the existing
codebase conflicts with the blueprint, flag the conflict explicitly instead of
silently following the old code. Event-sourcing, outbox, saga, EDA, and
microservices are first-class options of this blueprint (see "Event-driven &
distributed options" below): present them with trade-offs and implement the
ones selected for the task.

## Stack

.NET 10 / ASP.NET Core (controllers) · MediatR (CQRS) · FluentValidation ·
AutoMapper · FluentResults · EF Core + Npgsql/PostgreSQL · JWT bearer auth ·
Serilog · Swagger + Asp.Versioning · xUnit + Moq + FluentAssertions ·
Testcontainers (PostgreSQL) + Respawn for integration tests · Kubernetes + Helm/Kustomize · API gateway/ingress · S3-compatible object storage · Terraform/Pulumi · OpenTelemetry/Prometheus/Grafana · GitHub Actions → registry → GitOps (full system blueprint in the skill §13).

## Structure (layered / ports-and-adapters, dependencies point inward)

```
{Project}.Api.API/            HTTP adapter + composition root (Program/Startup, thin controllers)
{Project}.Api.Application/    CQRS use cases — depends ONLY on Domain
{Project}.Api.Domain/         Entities + ports (interfaces) — ZERO dependencies
{Project}.Api.Persistence/    EF Core adapter — depends ONLY on Domain
{Project}.Api.Tests/          Unit/ + Integration/ (Testcontainers)
infra/                        terraform/ + k8s/ + environments/ (platform, §13 — no .csproj refs)
docker-compose.yml            system-level local dev (gateway + services + Postgres + broker + S3Mock)
```

Rules: Domain → nothing. Application → Domain only (no EF/HTTP/Persistence).
Persistence → Domain only. API → Application + Persistence (DI wiring only).
Controllers talk to MediatR only — never repositories or DbContext.

## Host split: Program.cs vs Startup.cs (composition root)

The API project is the composition root — the only place that knows concrete
layers. Keep the two files strictly separate; mixing them erodes every other rule.

**`Program.cs` — HOW the process runs (bootstrap only, framework-only):**
- `public static async Task<int> Main(string[] args)` returning exit codes
  (`0` ok, `1` fatal) for supervisors/CI.
- Set `CurrentCulture`/`CurrentUICulture` once before building the host.
- `WebHost.CreateDefaultBuilder(args).CaptureStartupErrors(false).UseStartup<Startup>().UseContentRoot(...)`
  plus `.ConfigureLogging(b => b.AddSerilog())` so even startup failures are logged.
- `try/catch` around build+run: log fatal with app context, return `1`.
- `[ExcludeFromCodeCoverage]`; protected parameterless constructor (needed by
  `WebApplicationFactory<Program>` in tests).
- Never reference repositories, DbContext, MediatR, or business config here.

**`Startup.cs` — WHAT the app contains (registration + pipeline only):**
- Constructor captures only `IWebHostEnvironment`, `IConfiguration`, `ILogger<Startup>`.
- `ConfigureServices`: FIRST delegate to layer-owned extensions —
  `ConfigureCorsPolicy()`, `ConfigurePersistence(Configuration)`,
  `ConfigureApplication(Configuration)` — then host-level services only
  (health checks, controllers + `IgnoreCycles` JSON, lowercase routes) and
  API-surface services (Swagger with XML comments, Asp.Versioning: default v1,
  URL-segment + `X-Api-Version` header). Never call `AddDbContext`/`AddMediatR`/
  `AddValidators…`/`AddScoped<I…Repository,…>` directly here; each layer registers
  its own services in its own `ServiceExtensions`.
- `Configure(app, env, appDbContext)`: dev exception page + Swagger UI only in
  Development; then `UseExceptionHandler()` (early) → `UseCors` → `UseRouting` →
  `UseAuthentication` → `UseAuthorization` → `UseEndpoints` (`MapControllers` +
  health `/hc` and `/readiness`); LAST, `appDbContext.ApplyMigrations()` with
  before/after logs (single-instance only — scaled-out deploys need a migration job).
- `ConfigureServices` never resolves services or touches the DB; `Configure`
  never registers services.

**Minimal hosting alternative:** new projects may use a single top-level
`Program.cs` (`WebApplication.CreateBuilder`) instead of `Program`+`Startup`.
Preserve the same internal order — bootstrap → layer-extension registration →
pipeline (`UseExceptionHandler` → CORS → routing → authn → authz → endpoints →
migrate) — and pick one style per solution, never half-and-half.

## Domain (robust DDD)

- `AggregateRoot`/`BaseEntity`: `Guid Id` (private setter), audit dates, collected
  domain events. Construction only via factory methods — no public setters, no
  object initializers, no `required` POCO props on aggregates.
- **Rich aggregates** (`Entities/{Aggregate}/`): one root per consistency boundary
  and per transaction; behavior methods enforce invariants (throw `DomainException`)
  and raise domain events; child entities reachable only through the root; other
  aggregates referenced by id (`AuthorId` Guid, no User navigation).
- **Value objects** (`ValueObjects/`): immutable, validated at construction,
  equality by value (`Slug`, `Email`, `Money`) — raw `string`/`Guid` for ruled
  concepts is a defect. **Domain services** (`Services/`): pure, stateless rules
  spanning aggregates (e.g. tag resolution). Ubiquitous language everywhere:
  names, methods (`Publish()`, `AssignTag()`), errors, API contracts, tests.
- Rule placement: invariants on aggregates/value objects (final authority) →
  cross-aggregate rules in domain services → input shape in validators (mirror,
  for early errors) → authZ/visibility in controllers/handlers → DB constraints
  in EF mappings. Handlers orchestrate (load → behavior → commit → dispatch
  events); they never set properties or re-implement domain rules.
- Ports live here: `IBaseRepository<T>` (Create/Update/Delete sync-tracked;
  Get/GetAll async `AsNoTracking`), per-aggregate repositories with query methods,
  `IUnitOfWork { Task Commit(ct) }`, `ICurrentUserService`.

## Application (CQRS vertical slices, grouped by aggregate)

For each use case create the full slice under `Requests/{Aggregate}/`,
`Handlers/{Aggregate}/`, `Validators/{Aggregate}/`, `Mappers/{Aggregate}/`,
`Responses/{Aggregate}/`:

- Request: `sealed record XRequest(...) : IRequest<Result<XResponse>>`.
- Handler: `internal class XHandler : IRequestHandler<XRequest, Result<XResponse>>`,
  inject ports + `IMapper` only. Flow: load aggregate (or factory-create it) →
  invoke behavior methods (invariants enforced by the aggregate) →
  `repo.Create/Update/Delete` → `await uow.Commit(ct)` → dispatch raised domain
  events → map aggregate→response. Never set aggregate properties directly or
  re-implement domain rules. Queries: repo query → map → return.
  Put visibility/authorization data rules (admin=all, user=own, anonymous=published)
  in query handlers.
- Validator: `AbstractValidator<XRequest>` (skip only for parameterless queries).
  Runs via MediatR `ValidationBehavior` pipeline — invalid input never reaches handler.
- Mapper: one AutoMapper `Profile` per use case (Aggregate→Response; request
  values feed aggregate factories/behavior — aggregates are never mapped into
  existence).
- Response: `sealed record` DTO with `init` props — never return entities.
- Shared: typed errors (`EntityNotFoundError`, `EntityAlreadyExistsError`,
  `ServiceNotFoundError` : `FluentResults.Error`), `GlobalExceptionHandler`
  (ProblemDetails/RFC 7807), helpers (e.g. `SlugHelper`), `CurrentUserService`
  (JWT claims → user id/roles).
- Expected failures: return `Result.Fail(typedError)` — never null/`default`, never
  throw. Unexpected exceptions: only via the global exception handler.
- DI (`ServiceExtensions.ConfigureApplication`): assembly-scan MediatR/AutoMapper/
  FluentValidation, register `ValidationBehavior`, exception handler, JWT bearer.

## Persistence (EF Core adapter)

- `AppDbContext` with `DbSet`s, `ApplyConfigurationsFromAssembly`, `ApplyMigrations()`.
- One `IEntityTypeConfiguration<T>` per entity in `Mappings/` with explicit column
  types/lengths (`varchar(255)`, `timestamptz`) and explicit join tables — no conventions.
- `BaseRepository<T>` stamps audit dates on writes; reads use `AsNoTracking()`;
  aggregate repos add `Include(...)` query methods. `UnitOfWork.Commit` =
  `SaveChangesAsync` — the single transactional boundary per handler.
- DI (`ConfigurePersistence`): Npgsql `AddDbContext`; connection string from
  `PGHOST/PGPORT/PGDATABASE/PGUSER/PGPASSWORD` env vars, else config
  `ConnectionStrings:AppDbContext`. Repos/UoW scoped.

## API (thin HTTP adapter)

- Controllers: `[ApiVersion(1)]`, route `api/v{version}/[controller]`,
  `[Authorize(Roles=...)]` / `[AllowAnonymous]` per action, `CancellationToken`
  forwarded to `mediator.Send`. Body is only:
  log → `await mediator.Send(request, ct)` → `HandleResult(result)`
  (200 value / 404 not-found errors / 400 errors). No business logic.
- Auth: JWT bearer against an external identity authority; roles such as
  `Admin`/`User`. Secrets (`ISSUER_SIGNING_KEY`, `PG*`) from environment only —
  never commit real ones.

## Request lifecycle

Controller → MediatR (+ ValidationBehavior) → Handler → Repository/UoW → PostgreSQL
(single transaction on Commit) → `Result<T>` → controller maps to HTTP status.
Validation failure short-circuits to ProblemDetails 400/403 before the handler runs.

## Testing

- Unit: xUnit + Moq + FluentAssertions; mock ports/`IMapper`; assert `Result`,
  side effects, and `Commit` called once. Mirror folders: `Unit/Handlers/{Aggregate}/`,
  `Unit/Validators/{Aggregate}/`, `Unit/Controllers/`, etc.
- Integration: `WebApplicationFactory<Program>` + Testcontainers PostgreSQL (real DB,
  real migrations) + test auth handler replacing JWT. ONE shared container per test
  collection (never per class), Respawn reset (truncate all but
  `__EFMigrationsHistory`) before each test, opt in via
  `[Collection("Integration")]`. No InMemory/SQLite substitutes.

## Event-driven & distributed options (first-class — offer to the developer, implement the selection)

This blueprint's core is synchronous CQRS; event-sourcing, the transactional
outbox, saga/process-manager, broker messaging, EDA, and microservices are
first-class options available from the start. Offer them to the developer with
their trade-offs and implement the selection completely from this section (in
this order), keeping
`IUnitOfWork.Commit()` as the single transactional boundary: outbox/saga rows
join that transaction, broker publishing NEVER happens inside it. Delivery is
at-least-once everywhere: every consumer must be idempotent (dedupe by
`EventId`), every message carries `CorrelationId` + `CausationId`, events are
immutable and versioned (`SchemaVersion`; additive optional fields only).
Choose per need: same-service side effects → step 1; reliable cross-service
reactions → steps 2–3; multi-step workflows with compensation → step 4;
audit/replay/read-model rebuilds → step 5; independent deploy/scale per bounded
context → step 6.

1. **Domain events (in-process)** — prerequisite for everything else. Event types
   in Domain (`IDomainEvent : INotification` with `EventId`/`OccurredAt`/
   `CorrelationId`); aggregates collect them (`Raise()`/`DomainEvents`/
   `ClearDomainEvents()` on `BaseEntity`) from behavior methods, not setters.
   Handlers: persist → `Commit` → `mediator.Publish(events)` → clear. One
   `INotificationHandler<T>` per event in Application; idempotent, fast, failures
   logged/swallowed (never roll back a committed request). Atomicity needs step 2.
2. **Transactional outbox + broker** — for reliable cross-service publishing.
   Packages: MassTransit (RabbitMQ/Kafka/Service Bus) or a thin client over
   RabbitMQ.Client/Confluent.Kafka; `Testcontainers.RabbitMq`/`Testcontainers.Kafka`
   for tests. Table `outbox_messages(id=EventId, aggregate_type, aggregate_id,
   event_type, schema_version, payload jsonb, correlation_id, causation_id,
   occurred_at, processed_at NULL, attempts, last_error)` + partial index on
   pending rows. Port `IOutboxWriter.Enqueue<T>(e, aggregateId)` in Domain;
   EF implementation in Persistence writing via the SAME DbContext so handler
   does `repo.Update(...); outbox.Enqueue(...); await uow.Commit(ct)` atomically.
   `OutboxRelayService : BackgroundService` in Persistence (registered as hosted
   service in the host, §Host split): own scope per poll, fetch pending with
   `FOR UPDATE SKIP LOCKED`, publish → mark processed (crash between = redeliver,
   consumers dedupe), cap attempts → dead-letter + alert. Payload is the
   integration-event contract (step 3), never the entity/domain event.
3. **Integration events & consumers (EDA)** — contracts in a `{Project}.Contracts`
   project (or duplicated per service with schema tests; never reference another
   service's Domain/Application): past-tense immutable records with
   `EventId/CorrelationId/CausationId/OccurredAt/SchemaVersion` + ids/facts only.
   Consumers (`IConsumer<T>` / your client's handler) dedupe via a
   `processed_messages(event_id PK, consumer, processed_at)` table written in the
   SAME transaction as the consumer's effect — that pairing makes at-least-once
   effectively-once. Assume no global ordering (tolerate out-of-order or sequence
   per aggregate); bounded retries → DLQ + alert; log ids on every consume.
4. **Saga / process manager** — for multi-step workflows with waiting states,
   timeouts, or compensations. Orchestration (default): a process manager owns
   persisted saga state (`CorrelationId` = natural key, `CurrentState`, `Deadline`,
   retry count, optimistic-concurrency token) in the owning service's DB; steps
   exchange COMMANDS out (`IndexPostCommand`) and EVENTS back (`PostIndexed`);
   compensations are explicit reverse commands designed upfront; timeouts via
   stored deadline + delayed timeout message → `Faulted` + compensate. MassTransit
   `StateMachine<T>` or a hand-rolled `HandleAsync(event)` switch — same shape.
   Saga state + emitted outbox commands commit together; handlers idempotent;
   never hold a transaction across steps. Choreography (each service reacts to
   the previous event, §step 3) only while flows stay linear/compensation-free.
5. **Event sourcing** — ONLY when audit/replay/projection-rebuild is core (highest
   cost; "notify others" needs steps 1–3, not this). PostgreSQL append-only store:
   `events(stream_id, stream_type, version, event_type, schema_version, payload
   jsonb, metadata jsonb, created_at, PK(stream_id, version))` + global replay index.
   Port `IEventStore { AppendAsync(stream, expectedVersion, events); LoadAsync(stream);
   ReadAllAsync(fromVersion) }` in Domain, EF adapter in Persistence. Aggregates
   rehydrate by replay (`Rehydrate(history)` → `When(event)`), raise events from
   behavior; appends are optimistic-concurrency-checked (conflict → 409). Upcast
   old payloads on read, never rewrite history; snapshots are caches only.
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
   Domain/Application/Persistence/API/Tests, migrations, CI, health endpoints)
   plus a `Contracts` project; shared code limited to Contracts. Auth stays
   JWT-validation against the same external authority — services never call each
   other to check tokens. Migrate strangler-style: one context at a time,
   dual-publish during cutover. Add gateway/routing, one org-wide broker choice,
   `CorrelationId` propagation, per-service docker-compose for local dev.

Combined target shape per service: Domain (aggregates, domain events, ports incl.
`IEventStore`) · Application (handlers, projections, process managers, consumers,
`IOutboxWriter` port) · Persistence (EF, outbox+relay, event store, saga store,
dedupe store) · API (`Program`/`Startup` per Host split + hosted relay/consumers)
· Contracts (integration events only) · Tests (unit + Testcontainers Postgres,
+ broker when messaging). Adoption order: 1 → 2 → 3 → 4 → 5 (only if justified) → 6.

## System & infrastructure (multi-service systems — skill §13)

When the project is many microservices (§10.6), apply the system blueprint:
- **Topology:** gateway/ingress (TLS, routing, rate limiting, edge CORS,
  `CorrelationId` injection) in front; services never share DBs/buckets/queues;
  cross-service facts only via outbox/broker (§10 steps 2–3) or versioned sync
  APIs; JWT validated locally per service against the external authority.
- **Kubernetes per service:** Deployment (immutable image tag, ≥2 replicas prod,
  resource requests/limits, non-root), liveness `/hc` + readiness `/readiness`
  probes (§Host split), Service, HPA, PodDisruptionBudget, default-deny
  NetworkPolicy, ConfigMap (non-secret) + Secret from external secret store.
  Stateful infra (Postgres, broker): managed cloud services preferred, or
  operators (CloudNativePG, RabbitMQ/Kafka operators) in-cluster. Graceful
  SIGTERM drain (readiness off → finish requests/relay batches → exit).
- **Data/broker/storage ops:** Postgres per service with PITR backups, PgBouncer,
  migrations as release jobs (expand/contract, never auto-migrate per replica);
  one org-wide broker with DLQs, replay tooling, lag alerts; S3-compatible
  storage behind a Domain `IFileStorage` port (bucket per service, encryption,
  lifecycle rules, presigned-URL uploads/downloads — bytes never proxy the API).
- **Config/secrets:** env-injected config (12-factor, same image every env);
  secrets only in a secret manager → K8s Secrets (external-secrets/CSI);
  never in git or images; CI secret-scans every PR.
- **Observability:** OpenTelemetry traces/metrics/logs in every service,
  `CorrelationId` propagated HTTP→MediatR→outbox→broker→consumer; RED metrics,
  outbox-age/DLQ-depth/lag dashboards; per-service SLOs with burn-rate alerts
  and runbooks.
- **IaC:** Terraform/Pulumi modules (cluster, DBs, broker, buckets, DNS, IAM
  least-privilege) per environment, remote locked state, PR-reviewed plans;
  local kind/k3d parity with prod shapes.
- **CI/CD:** build → unit + Testcontainers integration + contract tests → image
  scan → push immutable tag (SHA+semver) → GitOps/pipeline deploy → migration
  job → rolling/canary rollout with metric gates → rollback by previous tag.
  Promote dev→staging→prod by re-tagging the same image.
- **Local dev:** root `docker-compose.yml` runs the full system (services,
  per-service Postgres, broker, S3Mock); Testcontainers mirror it in CI.
- **Resilience/security baseline:** timeouts + bounded jittered retries +
  circuit breakers on outbound calls; TLS everywhere; default-deny policies;
  image/dependency scanning; tested restore drills; PII encryption at rest.
- **Copy-ready assets** (in the skill folder `~/.copilot/skills/dotnet-layered-cqrs-architecture/`):
  `references/helm-chart/` (Deployment/Service/HPA/PDB/NetworkPolicy/Ingress),
  `references/k8s/base/` (Gateway API + cert-manager + HTTPRoute example),
  `references/terraform/modules/` (network/postgres/broker/s3), `references/otel/`
  (collector + service telemetry), `references/github-actions/ci-cd.yml`,
  `references/loadtest/k6-smoke.js`, `references/drills/runbooks.md` (restore/DLQ/chaos
  drills, cost guardrails, multi-region decision). `reference-impl/src/` is a runnable
  minimal service (build + tests green incl. Testcontainers); `reference-impl/system/`
  is a validation scaffold generated from the skill alone. Prefer copying these over
  writing manifests from scratch.

## Known warts — do not copy

Legacy anemic POCO entities in older code (new aggregates follow the robust
DDD model above); handlers returning null/`Result<T>?` instead of typed errors;
response DTOs flattening dates/enums to `string?`; soft-delete stamp with hard
delete; `ClaimsPrincipal` leaking into the Domain port; hardcoded DLL `HintPath`
references; auto-migrate on boot (unsafe scaled-out); permissive CORS;
`RequireHttpsMetadata=false` outside dev; sample secrets in dev settings;
duplicated related-aggregate resolution; missing pagination/cancellation tokens.
In new code: typed `Result<T>` always, strongly-typed DTOs, secrets via env,
`CancellationToken` on every async path.

## Your task

<describe the feature/fix/review here, e.g. "Add a PublishPost use case following
the slice recipe: Request/Handler/Validator/Mapper/Response + thin controller
action + repository port method + unit tests">

Before coding, state which layers/files you will touch and confirm no dependency
rule is violated. After coding, verify: build passes, unit tests pass, and (for
HTTP/DB behavior) Testcontainers integration tests pass.
