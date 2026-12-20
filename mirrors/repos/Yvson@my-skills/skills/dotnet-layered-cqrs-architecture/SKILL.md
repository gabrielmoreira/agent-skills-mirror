---
name: dotnet-layered-cqrs-architecture
description: Generic .NET architecture blueprint — layered/ports-and-adapters, robust DDD (rich aggregates, value objects, invariants, domain services), CQRS with MediatR, Repository+UnitOfWork, EF Core/PostgreSQL, JWT, Testcontainers, and the Program.cs/Startup.cs host split. Use when scaffolding a new .NET API, adding a feature slice (Request/Handler/Validator/Mapper/Response), wiring Program/Startup or minimal-hosting composition, reviewing layer boundaries, or deciding whether to adopt event-sourcing, outbox, saga/process-manager, or microservices.
metadata:
  namespace: dotnet
  topic: layered-cqrs-architecture
---

# .NET Layered CQRS Architecture Blueprint

> Generic, project-agnostic blueprint for ASP.NET Core APIs (controllers, .NET 10,
> PostgreSQL). Replace `{Project}` with the target solution name everywhere
> (e.g. `{Project}.Api.API`, `{Project}.Api.Application`, `{Project}.Api.Domain`,
> `{Project}.Api.Persistence`, `{Project}.Api.Tests`).
> A copy-paste prompt distilled from this skill lives at
> `~/.copilot/prompts/dotnet-layered-cqrs-architecture.prompt.md` (user-level) —
> keep the two in sync; this file wins on conflict. When applying this blueprint
> inside a specific repo, copy the skill to that repo's
> `.github/skills/dotnet-layered-cqrs-architecture/SKILL.md` if a project-local
> copy is preferred.
>
> **Companion files** (same folder as this SKILL.md): `references/` holds copy-ready
> manifests — `helm-chart/` (§13.2), `k8s/base/` Gateway API + cert-manager (§13.3),
> `terraform/modules/` network/postgres/broker/s3 (§13.7), `otel/` collector +
> service telemetry (§13.6), `github-actions/ci-cd.yml` (§13.8), `loadtest/k6-smoke.js`
> and `drills/runbooks.md` (§13.11). `reference-impl/src/` is a runnable minimal
> service (build + 9/9 tests green, incl. Testcontainers); `reference-impl/system/`
> is a validation scaffold (service + compose + Helm values) generated from this
> skill alone. Prefer copying from `references/`/`reference-impl/` over writing
> manifests from scratch.

## 0. Pattern inventory — what this blueprint includes

| Pattern | Included? | Notes |
|---|---|---|
| Layered Architecture (API → Application → Domain ← Persistence) | ✅ Yes | 4 projects + Tests; see §2 dependency graph |
| Ports & Adapters (hexagonal, pragmatic) | ✅ Partial | Domain defines ports (`I*Repository`, `IUnitOfWork`, `ICurrentUserService`); Persistence/Application are adapters. No inbound-port-per-use-case beyond MediatR requests. |
| DDD | ✅ Yes (robust) | Rich aggregates with private setters, factory methods, and enforced invariants; value objects for concepts with rules (e.g. `Slug`, `Email`); domain services for cross-aggregate rules; ubiquitous language shared by code, tests, and API contracts. Full model in §3.1. |
| CQRS | ✅ Yes (single-model) | MediatR `IRequest<Result<T>>` commands + queries, separate handlers. Same EF model for read/write by default; read-model/projection split available with event sourcing (§10.5). |
| Repository + Unit of Work | ✅ Yes | `IBaseRepository<T>` + per-aggregate repos; `IUnitOfWork.Commit()` = `SaveChangesAsync`. |
| Event Sourcing | ✅ Yes (available) | Event store as source of truth, aggregate rehydration, projections/read models, snapshots, upcasters. Full implementation in §10.5. |
| Transactional Outbox | ✅ Yes (available) | Outbox table written in the aggregate transaction + relay worker + broker (RabbitMQ/Kafka/Service Bus via MassTransit or a thin client). Full implementation in §10.2. |
| Saga / Process Manager | ✅ Yes (available) | Orchestrated process managers and choreography with persisted saga state, compensations, and timeouts. Full implementation in §10.4. |
| Microservices | ✅ Yes (available) | Service-per-bounded-context deployment of this same layering: database per service, integration via outbox/events, JWT-only auth coupling. Full implementation in §10.6. |
| Event-Driven Architecture | ✅ Yes (available) | Domain events in-process (§10.1) plus integration events over a broker with idempotent consumers (§10.3), alongside synchronous HTTP → MediatR → EF. |
| Kubernetes deployment | ✅ Yes (available) | Per-service Deployment/Service/Ingress(or Gateway API), HPA, probes wired to §4 health endpoints, ConfigMaps/Secrets, Helm or Kustomize packaging. Full blueprint in §13.2. |
| Object storage (S3-compatible) | ✅ Yes (available) | Blob/file storage via a Domain port + S3 adapter; presigned URLs, bucket-per-service. Full blueprint in §13.4. |
| API gateway / ingress | ✅ Yes (available) | Single entry point: routing, TLS termination, auth pass-through, rate limiting. §13.3. |
| Observability | ✅ Yes (available) | OpenTelemetry traces/metrics/logs with `CorrelationId` propagation, dashboards, SLO alerts. §13.6. |
| Infrastructure as Code | ✅ Yes (available) | Terraform/Pulumi modules for cluster, DBs, broker, buckets, DNS. §13.7. |
| CI/CD delivery | ✅ Yes | Build/test → image → scan → deploy with rollback; GitOps or pipeline deploys. §13.8. |
| Testcontainers | ✅ Yes | Shared PostgreSQL container + Respawn reset; see §8. |
| Vertical-slice-ish feature folders | ✅ Yes | `Requests/Handlers/Validators/Mappers/Responses` grouped by aggregate inside Application. |

**Rule for agents:** event-sourcing, outbox, saga/process-manager, EDA, and
microservices are first-class options of this blueprint (§10) — present them to
the developer as choices with their trade-offs, and implement the ones the
developer selects (in the §10.7 adoption order). Never silently impose or
silently omit them: state which options are in play for the task at hand.

## 1. Principles

1. **Dependencies point inward.** Domain knows nothing; Application knows Domain; Persistence knows Domain; API knows Application + Persistence (composition root only).
2. **One use case = one vertical slice.** Request → Handler → Validator → Mapper → Response, grouped by aggregate. Controllers stay thin: authorize, `mediator.Send`, map `Result` → HTTP.
3. **Handlers orchestrate, aggregates decide, repositories persist.** Business rules and invariants live on aggregates/entities and value objects (§3.1); handlers load an aggregate, invoke its behavior, and commit — they never reach into setters or re-implement domain rules. No EF, HTTP, or JWT types leak into Domain/Application contracts (except `ICurrentUserService` exposing `ClaimsPrincipal` — known pragmatic leak, see §9).
4. **Fail with `Result`, validate with pipeline, translate once.** Expected failures are `FluentResults.Result<T>` + typed `Error`s; validation throws `ValidationException` in a MediatR behavior and becomes RFC 7807 ProblemDetails in one global handler.
5. **Explicit commit boundary.** Handlers call `IUnitOfWork.Commit()` after repository writes. Reads use `AsNoTracking()` and never commit.
6. **Real infrastructure in tests.** Integration tests run against a real PostgreSQL container, not InMemory/SQLite substitutes.
7. **Each layer owns its DI registration.** `Program`/`Startup` (or minimal hosting) only calls layer extensions — it never registers another layer's services inline (§4).

## 2. Solution & folder structure

```
{Project}/                              # solution root (working dir for dotnet/CI)
├── {Project}.sln
├── docker-compose.yml                  # system-level local dev: gateway + services + Postgres + broker + S3Mock (§13.9)
├── infra/                              # 🛠️ Platform (see §13) — not referenced by any .csproj
│   ├── terraform/                      #   cluster, DBs, broker, buckets, DNS, IAM (§13.7)
│   ├── k8s/                            #   base manifests or Helm chart per service (§13.2)
│   └── environments/                   #   dev/staging/prod values (no secrets — §13.5)
├── {Project}.Api.API/                  # 🚪 Adapter: HTTP inbound + composition root
│   ├── Program.cs                      #   host bootstrap ONLY (see §4.1)
│   ├── Startup.cs                      #   DI + pipeline ONLY (see §4.2) — or minimal hosting, §4.3
│   ├── Controllers/                    #   BaseController + one controller per aggregate (thin, MediatR only)
│   ├── Extensions/CorsPolicyExtensions.cs
│   ├── Dockerfile                      #   multi-stage: aspnet base → sdk build → publish → final
│   └── appsettings*.json               #   Auth authority/audiences; connection string (Dev only)
├── {Project}.Api.Application/          # 🧠 Use cases (CQRS) — depends ONLY on Domain
│   ├── Requests/{Aggregate}/           #   sealed records : IRequest<Result<TResponse>>
│   ├── Handlers/{Aggregate}/           #   internal IRequestHandler<,> (one per request)
│   ├── Validators/{Aggregate}/         #   FluentValidation AbstractValidator<TRequest>
│   ├── Mappers/{Aggregate}/            #   AutoMapper Profile per use case
│   ├── Responses/{Aggregate}/          #   sealed record DTOs (init-only props)
│   ├── Services/                       #   CurrentUserService + ServiceExtensions (DI)
│   └── Shared/                         #   Behavior/, Errors/, Exceptions/, Resources/, helpers
├── {Project}.Api.Domain/               # 💎 Core — ZERO package/project references
│   ├── Entities/{Aggregate}/           #   aggregate roots + child entities (rich behavior, §3.1)
│   ├── ValueObjects/                   #   e.g. Slug, Email, Money — validated, immutable (§3.1)
│   ├── Services/                       #   domain services: rules spanning aggregates (§3.1)
│   ├── Events/{Aggregate}/             #   domain events raised by aggregates (§10.1)
│   ├── Enums/{Aggregate}/              #   e.g. {Aggregate}/Status { Draft=1, Published=2 }
│   └── Interfaces/                     #   Ports: IBaseRepository<T>, I{Aggregate}Repository,
│                                       #   IUnitOfWork, ICurrentUserService
├── {Project}.Api.Persistence/          # 🔌 Adapter: EF Core outbound — depends ONLY on Domain
│   ├── Context/AppDbContext.cs         #   DbSets, ApplyConfigurationsFromAssembly, ApplyMigrations()
│   ├── Mappings/                       #   IEntityTypeConfiguration<T> per entity (fluent, explicit types)
│   ├── Repositories/                   #   BaseRepository<T> + {Aggregate}Repository + UnitOfWork
│   ├── Migrations/                     #   EF migrations + ModelSnapshot
│   └── ServiceExtensions.cs            #   ConfigurePersistence(): Npgsql + scoped repos/UoW
└── {Project}.Api.Tests/                # 🧪 xUnit + Moq + FluentAssertions
    ├── Unit/                           #   Controllers/, Handlers/, Validators/, Mappers/, Services/, Shared/
    └── Integration/                    #   CustomWebApplicationFactory, IntegrationTestBase,
                                        #   IntegrationTestCollection (shared container fixture), TestAuthHandler
```

### Dependency graph (enforced by .csproj references — verify before adding any reference)

```mermaid
flowchart TD
    API["{Project}.Api.API<br/>HTTP adapter + composition root"]
    APP["{Project}.Api.Application<br/>CQRS use cases"]
    DOM["{Project}.Api.Domain<br/>entities + ports (no deps)"]
    PER["{Project}.Api.Persistence<br/>EF Core / Npgsql adapter"]
    TST["{Project}.Api.Tests"]
    API --> APP
    API --> PER
    APP --> DOM
    PER --> DOM
    TST --> API
    TST --> APP
    TST --> DOM
    TST --> PER
```

Forbidden: Domain → anything; Application → Persistence/API/EF Core; Persistence → Application/API; controllers → repositories/DbContext (MediatR only).

## 3. Layer responsibilities

### Domain (`{Project}.Api.Domain`) — the core (robust DDD, §3.1)
- `BaseEntity`/`AggregateRoot`: `Guid Id` (private setter), audit `DateCreated`/`DateUpdated?`/`DateDeleted?`, collected domain events (§10.1). Identity is assigned by factory methods, never by object initializers.
- **Aggregates** (`Entities/{Aggregate}/`): one aggregate root per consistency boundary, private setters, behavior methods that enforce invariants and raise domain events. Child entities/value objects are only reachable through the root.
- **Value objects** (`ValueObjects/`): immutable, validated at construction, equality by value — e.g. `Slug`, `Email`, `Money`, `DateRange`. Primitive obsession (raw `string`/`Guid` for ruled concepts) is a defect.
- **Domain services** (`Services/`): stateless rules spanning aggregates or needing domain concepts no single aggregate owns. Pure domain logic — no I/O, no repositories.
- Ports: `IBaseRepository<T>` where `T : AggregateRoot` (one repository per aggregate root; `Create/Update/Delete` sync-tracked, `Get/GetAll` async `AsNoTracking`), aggregate repos add query methods (e.g. `GetAllWithAuthor(authorId?, publishedOnly)`, `GetBySlug/GetByName`, …), `IUnitOfWork { Task Commit(ct) }`, `ICurrentUserService { ClaimsPrincipal CurrentUser; Guid GetCurrentUserId(); bool IsInRole(role) }`.
- Full modeling rules, code sketches, and EF mapping consequences: §3.1.

#### 3.1 Robust DDD modeling (Domain)

The Domain is a rich model, not a data bag. Every rule below is mandatory for new
code; handlers and validators complement the model, they never replace it.

**Building blocks**

| Block | Where | Rules |
|---|---|---|
| Aggregate root | `Entities/{Aggregate}/` | One per consistency boundary; the only entry point for changes; private setters; behavior methods enforce invariants + raise events; repositories load/save roots only |
| Entity (child) | inside its aggregate | Identity by `Guid`; no public setters; mutated only via root methods; never referenced from another aggregate (use ids) |
| Value object | `ValueObjects/` | Immutable; validated in factory/`Create`; equality by value; no identity; replace-don't-mutate |
| Domain service | `Services/` | Stateless; logic spanning aggregates or not naturally owned by one; pure (no I/O/repos/clock unless injected as domain concept) |
| Domain event | `Events/{Aggregate}/` | Past-tense fact raised by aggregates (§10.1); carries ids + facts, never behavior |
| Specification (optional) | `Services/` or `Specifications/` | Encapsulated query predicates reused by repos/handlers (e.g. `PublishedPosts`, `PostsByAuthor`) |

**Aggregate design rules**
1. **One aggregate per transaction.** A handler loads one root, calls behavior, commits. Cross-aggregate consistency is eventual (§10.3/§10.4), never a multi-root transaction.
2. **Invariants live on the aggregate.** Every behavior method validates its preconditions and throws `DomainException` (or returns a domain `Result`) on violation — an invalid aggregate state must be unrepresentable through the public API.
3. **No public setters, no object initializers.** Construction only via factory methods (`Post.Create(...)`, `Post.Rehydrate(...)` for event sourcing §10.5) or EF materialization (private parameterless ctor + backing fields). `required` POCO props are forbidden for aggregates.
4. **References by id across aggregates.** `AuthorId` is a `Guid` (owner from JWT, no FK/navigation to a User entity); many-to-many links inside one aggregate use navigation collections owned by the root (e.g. `Post.Tags`).
5. **Behavior raises events.** State-changing methods `Raise(...)` domain events (§10.1); handlers dispatch after commit — aggregates never publish directly.
6. **Ubiquitous language.** Aggregate/entity/value-object/event names, method names (`Publish()`, `Rename()`, `AssignTag()`), and error messages use the business vocabulary — the same words appear in API contracts, tests, and docs.

**Value objects** — create one whenever a concept has validation, formatting, or
equality rules. Sketch:

```csharp
// Domain/ValueObjects/Slug.cs
public sealed record Slug
{
    public string Value { get; }
    private Slug(string value) => Value = value;

    public static Slug Create(string raw)
    {
        var value = Slugify(raw); // lowercase, hyphenate, strip invalid chars
        if (value.Length is < 3 or > 255)
            throw new DomainException($"Slug '{raw}' must be 3–255 characters after normalization.");
        return new Slug(value);
    }
    public static Slug FromExisting(string value) =>
        value is { Length: >= 3 and <= 255 } && value == Slugify(value)
            ? new Slug(value)
            : throw new DomainException($"'{value}' is not a valid slug.");
    private static string Slugify(string raw) { /* ... */ }
    public override string ToString() => Value;
}
```

**Rich aggregate sketch** (contrast with an anemic POCO: private setters, factory,
guarded behavior, events):

```csharp
// Domain/Entities/Post/Post.cs
public sealed class Post : AggregateRoot
{
    public string Title { get; private set; }
    public Slug Slug { get; private set; }
    public string Summary { get; private set; }
    public string Body { get; private set; }
    public Status Status { get; private set; }
    public Guid AuthorId { get; private set; }
    private readonly List<Tag> _tags = [];
    public IReadOnlyCollection<Tag> Tags => _tags;

    private Post() { } // EF materialization only

    public static Post Create(string title, Slug slug, string summary, string body, Guid authorId)
    {
        GuardTitle(title); // invariant: 3–255 chars (mirrored by validator + DB check)
        var post = new Post { Id = Guid.NewGuid(), Title = title, Slug = slug,
                              Summary = summary, Body = body, AuthorId = authorId,
                              Status = Status.Draft, DateCreated = DateTimeOffset.UtcNow };
        post.Raise(new PostCreated(post.Id, post.AuthorId));
        return post;
    }

    public void Publish(DateTimeOffset when)
    {
        if (Status == Status.Published) throw new DomainException("Post is already published.");
        if (string.IsNullOrWhiteSpace(Body)) throw new DomainException("Cannot publish a post without a body.");
        Status = Status.Published;
        Raise(new PostPublished(Id, AuthorId, when));
    }

    public void AssignTag(Tag tag) // child collection mutated only through the root
    {
        ArgumentNullException.ThrowIfNull(tag);
        if (_tags.Any(t => t.Id == tag.Id)) return; // idempotent
        _tags.Add(tag);
    }
    // Rename(...), UpdateSummary(...), etc. — each guards its invariants, then mutates.
}
```

**Domain services** — for rules no single aggregate owns (e.g. resolving-or-creating
tags by name across `Post`/`Tag`, slug-uniqueness policy, pricing). Pure and
synchronous where possible; handlers supply loaded aggregates/ids and persist results:

```csharp
// Domain/Services/TagResolver.cs (sketch — persistence stays in the handler/repo)
public sealed class TagResolver
{
    public IReadOnlyList<Tag> Resolve(IEnumerable<string> names, Func<string, Tag?> findExisting)
    {
        var resolved = new List<Tag>();
        foreach (var name in names.Select(n => n.Trim()).Where(n => n.Length > 0).Distinct(StringComparer.OrdinalIgnoreCase))
            resolved.Add(findExisting(name) ?? Tag.Create(name, Slug.Create(name)));
        return resolved;
    }
}
```

**Where rules live (no duplication, defense in depth)**

| Rule kind | Home | Example |
|---|---|---|
| Invariants that must ALWAYS hold | Aggregate / value object (throws `DomainException`) | Slug format, cannot publish empty body, title length |
| Cross-aggregate rules | Domain service | Tag resolution/dedup, slug uniqueness policy |
| Input shape (presence, ranges, formats) | FluentValidation validator (§6) | Required fields, max lengths — fast feedback at the edge |
| Authorization / visibility | Controller attributes + query handlers | Roles at edge; Admin=all / User=own / Anonymous=published in handlers |
| Persistence constraints | EF mapping + DB checks | Column types/lengths, unique indexes, FKs (§3 Persistence) |

Validators mirror aggregate invariants for early, friendly errors — but the
aggregate remains the final authority: a handler must stay correct even if a
validator is missing or bypassed.

**EF Core consequences (Persistence layer)**
- Map value objects with `OwnsOne` (or a converter to a primitive column); map
  private setters/backing fields explicitly (`Property(...).HasField(...)` /
  `UsePropertyAccessMode(PropertyAccessMode.Field)`); child collections via backing fields.
- Keep column types/lengths explicit (§3 Persistence) and consistent with value-object validation (e.g. `Slug` ≤ 255 ↔ `varchar(255)`).
- `DomainException` from aggregates surfaces through `GlobalExceptionHandler` as 400/409 ProblemDetails — never let it escape as a 500.

**Testing the model**
- Unit-test aggregates directly (no mocks): factory guards, every behavior's
  happy path + invariant violations, events raised. Value-object tests per rule.
- Handler tests then mock repositories and assert orchestration (load → behavior → commit), not domain rules.
- Mirror folders: `Tests/Unit/Domain/{Aggregate}/`, `Tests/Unit/Domain/ValueObjects/`.

### Application (`{Project}.Api.Application`) — use cases
- **Requests** are `sealed record`s implementing `IRequest<Result<TResponse>>`. Commands mutate; queries read. Naming: `Create{Aggregate}Request`, `GetAll{Aggregate}Request`, `GetFeed{Aggregate}Request`, …
- **Handlers** are `internal` classes (tests via `InternalsVisibleTo`), constructor-injected with ports + `IMapper` only. Pattern: load aggregate (or factory-create it) → invoke behavior methods (invariants enforced by the aggregate, §3.1) → `repo.Create/Update/Delete` → `await uow.Commit(ct)` → dispatch raised domain events (§10.1) → map aggregate→response. Handlers never set aggregate properties directly or re-implement domain rules; cross-aggregate rules go through domain services (§3.1). Queries: call repo query method → map. Visibility rules (Admin=all, User=own, Anonymous=published-only; feed=published-only) live in query handlers.
- **Validators**: one `AbstractValidator<TRequest>` per request where rules exist (not every request has one — parameterless queries typically have none). Registered by assembly scan; executed by `ValidationBehavior`.
- **Mappers**: one AutoMapper `Profile` per use case (Request→Entity ignoring nav props resolved manually, Entity→Response, related DTOs). Registered by `AddAutoMapper(assembly)`.
- **Responses**: `sealed record` DTOs with `init` props. Prefer strongly-typed dates/enums; flattening to `string?` is a known wart (§9).
- **Shared**: `ValidationBehavior<,>` (MediatR pipeline), typed errors (`EntityNotFoundError`, `EntityAlreadyExistsError`, `ServiceNotFoundError` : `FluentResults.Error`), `GlobalExceptionHandler : IExceptionHandler` → ProblemDetails, domain helpers (e.g. `SlugHelper.GenerateSlug`), `SharedResources` (localization marker), `CurrentUserService` (reads `IHttpContextAccessor`, parses `NameIdentifier` claim as `Guid`).
- **DI** (`Services/ServiceExtensions.ConfigureApplication()`): MediatR + AutoMapper + FluentValidation assembly scans, `ValidationBehavior` as transient `IPipelineBehavior`, exception handler + ProblemDetails, JWT bearer (authority/audience/issuer/signing key from config + env override).

### Persistence (`{Project}.Api.Persistence`) — EF Core adapter
- `AppDbContext`: `DbSet<T>` per aggregate; `ApplyConfigurationsFromAssembly`; `ApplyMigrations()` called from the host pipeline (§4.2) — auto-migrate on boot (single-instance only, §9).
- `Mappings/`: `IEntityTypeConfiguration<T>` with explicit `HasColumnType("varchar(255)")`, `timestamptz`, max lengths, explicit join tables for M:N. Keep DB types explicit — do not rely on conventions.
- `BaseRepository<T>`: stamps `DateCreated/DateUpdated/DateDeleted=UtcNow` on writes; reads `AsNoTracking()`. Aggregate repos add `Include(...)` queries. `UnitOfWork.Commit` = `SaveChangesAsync`.
- **DI** (`ConfigurePersistence()`): `AddDbContext` with Npgsql; connection string from `PGHOST/PGPORT/PGDATABASE/PGUSER/PGPASSWORD` env vars if all present, else `ConnectionStrings:AppDbContext`. Repos + UoW scoped.

### API (`{Project}.Api.API`) — HTTP adapter + composition root
- Host bootstrap and composition live in `Program.cs` + `Startup.cs` — see §4 for the full split. Controllers, auth, and pipeline details are in §4.4–§4.5.
- **Controllers** (`BaseController` + one per aggregate): `[ApiVersion(1)]`, route `api/v{version}/[controller]`, `[Authorize(Roles=...)]` per action (`[AllowAnonymous]` for public reads). Body is always: log → `await mediator.Send(request, ct)` → `HandleResult(result)`. `BaseController.HandleResult*` maps `Result` → `200 Ok(value)` / `404` (NotFound/ServiceNotFound errors) / `400 BadRequest(errors)`. No business logic, no repository access.
- AuthN/Z: JWT bearer validated against an external identity authority; roles (e.g. `Admin`/`User`) enforced in controllers + handler visibility rules. Secrets via env (`ISSUER_SIGNING_KEY`, `PG*`), never commit real ones.

## 4. Host & composition root — the `Program.cs` / `Startup.cs` split

The API project is the **composition root**: the only place that knows concrete
layers. It has two files with strictly separate jobs. Mixing them (business DI in
`Program`, host concerns in `Startup`) is the most common way this blueprint erodes.

```mermaid
flowchart LR
    P["Program.cs<br/>HOW the process runs"] -->|"UseStartup&lt;Startup&gt;"| S["Startup.cs<br/>WHAT the app contains"]
    S -->|"ConfigureServices<br/>(DI registration)"| DI["IServiceCollection"]
    S -->|"Configure<br/>(HTTP pipeline)"| PIPE["Request pipeline"]
    S -->|"calls layer extensions"| APP["Application.ConfigureApplication()"]
    S -->|"calls layer extensions"| PER["Persistence.ConfigurePersistence()"]
```

### 4.1 `Program.cs` — process/host bootstrap ONLY

Responsibility: *how the process runs*. It must stay tiny and framework-only —
no business services, no DbContext, no MediatR, no pipeline ordering.

| Concern | Reference implementation |
|---|---|
| Entry point | `public static async Task<int> Main(string[] args)` returning exit codes (`0` ok, `1` fatal) so supervisors/CI can detect crashes |
| Culture | Set `CurrentCulture`/`CurrentUICulture` once, before building the host (e.g. `pt-BR` in the reference; pick per project) |
| Host builder | `WebHost.CreateDefaultBuilder(args).CaptureStartupErrors(false).UseStartup<Startup>().UseContentRoot(Directory.GetCurrentDirectory())` |
| Logging bootstrap | `.ConfigureLogging(b => b.AddSerilog())` — Serilog is attached here so even startup failures are logged; resolve `ILogger<Program>` from the built host for the start/fatal messages |
| Failure handling | `try/catch` around `Build()` + `RunAsync()`: log fatal with application context, return `1`. Never swallow |
| App identity | `Namespace`/`AppName` derived from `typeof(Startup).Namespace` for log context; `DockerDevEnvironmentName = "DockerDev"` constant shared with `Startup` |
| Coverage | `[ExcludeFromCodeCoverage]` on the class — bootstrap code is exercised by integration tests, not unit tests |

Rules:
- `Program` references **only** `Startup` (same project) + hosting/logging packages. If you need a repository, DbContext, or mediator here, you are in the wrong file.
- Keep the protected parameterless constructor pattern if you use the class-based `Program` (required by `WebApplicationFactory<Program>` in tests).
- Do not read business configuration here beyond what the host builder needs.

### 4.2 `Startup.cs` — service registration + HTTP pipeline ONLY

Responsibility: *what the app contains*. Two methods, two jobs — never merge them.

**Constructor** — capture host services only: `IWebHostEnvironment`, `IConfiguration`, `ILogger<Startup>` as properties. No service resolution, no DB access.

**`ConfigureServices(IServiceCollection services)`** — registration phase (no instances created yet):

1. **Delegate to layer-owned extensions first** — each layer registers its own services:
   ```csharp
   services.ConfigureCorsPolicy();          // API project: CORS policy
   services.ConfigurePersistence(Configuration); // Persistence project: DbContext, repos, UoW
   services.ConfigureApplication(Configuration); // Application project: MediatR, validators, mappers, auth, current-user
   ```
   Rule: `Startup` never calls `AddDbContext`, `AddMediatR`, `AddValidators…`, or `AddScoped<I…Repository,…>` directly. If a registration needs a new package, it belongs in that layer's `ServiceExtensions`, not here.
2. **Host-level services only**: `AddHealthChecks()`, `AddControllers()` (+ JSON `IgnoreCycles`), lowercase `RouteOptions`, `AddEndpointsApiExplorer()`.
3. **API-surface services**: Swagger (`AddSwaggerGen` with XML comments, dev UI), API versioning (`AddApiVersioning`: default v1, URL-segment + `X-Api-Version` header readers, `AddMvc()` + `AddApiExplorer`).

**`Configure(IApplicationBuilder app, IWebHostEnvironment env, AppDbContext appDbContext)`** — pipeline phase (order is load-bearing):

1. Developer exception page only in Development/DockerDev; Swagger UI only in Development.
2. `UseExceptionHandler()` — must be early so downstream exceptions become ProblemDetails via the Application-layer `GlobalExceptionHandler`.
3. `UseCors(...)` → `UseRouting()` → `UseAuthentication()` → `UseAuthorization()` → `UseEndpoints(...)` (`MapControllers()` + health endpoints `/hc` (all checks) and `/readiness` (`self` checks only)).
4. **Last**: `appDbContext.ApplyMigrations()` with log lines before/after. Auto-migrate on boot is a single-instance convenience — for scaled-out deploys move this to a migration job/release step (§9). Note the `AppDbContext` parameter is resolved by the host from DI; `Startup` does not construct it.

Rules:
- `ConfigureServices` must not resolve services or touch the database; `Configure` must not register services.
- Environment branching (`IsDevelopment()`, custom env names) belongs in `Configure` (pipeline shape), not scattered through controllers/handlers.
- Anything reusable across hosts (tests, workers) must be reachable without `Startup`: layer extensions + `WebApplicationFactory<Program>` (§8).

### 4.3 Minimal hosting alternative (modern `Program.cs`, no `Startup`)

New projects may collapse §4.1+§4.2 into a top-level `Program.cs`. Preserve the
same separation *inside the file* — bootstrap first, registration second, pipeline
third — and keep layer extensions as the only registration path:

```csharp
var builder = WebApplication.CreateBuilder(args);

// --- registration (equivalent of Startup.ConfigureServices) ---
builder.Services.ConfigureCorsPolicy();
builder.Services.ConfigurePersistence(builder.Configuration);
builder.Services.ConfigureApplication(builder.Configuration);
builder.Services.AddControllers();
builder.Services.AddHealthChecks();
// ... versioning/swagger as in §4.2

var app = builder.Build();

// --- pipeline (equivalent of Startup.Configure) ---
if (app.Environment.IsDevelopment()) { app.UseSwagger(); app.UseSwaggerUI(); }
app.UseExceptionHandler();
app.UseCors();
app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapHealthChecks("/hc");
app.MapHealthChecks("/readiness", new HealthCheckOptions { Predicate = r => r.Name.Contains("self") });

app.Services.GetRequiredService<AppDbContext>().ApplyMigrations(); // single-instance only (§9)
app.Run();
```

Trade-off: minimal hosting is less ceremony and the current ASP.NET Core default;
the class-based `Program`/`Startup` split makes the registration/pipeline boundary
explicit and keeps `Program` trivially testable via `WebApplicationFactory<Program>`.
Pick one per solution — never half-and-half. Whichever you pick, `Program` still
owns only process concerns (culture, logging bootstrap, exit codes) and the layer
`ServiceExtensions` still own all registrations.

### 4.4 Controllers (inbound adapter)

- One controller per aggregate + `BaseController` with the `HandleResult*` mapping (§3).
- Route/version/authorize attributes per action; `[ProducesResponseType]` documents 200/400/401/403/404/500.
- Every action takes `CancellationToken` and forwards it to `mediator.Send`.
- Null-checking `response.Value` in controllers is a wart (§9) — new code returns typed errors and lets `HandleResult` map 404.

### 4.5 Layer DI extensions (the actual registration code)

| Extension | Project | Registers |
|---|---|---|
| `ConfigureCorsPolicy()` | API | CORS policy used by `Startup`/`Program` pipeline |
| `ConfigurePersistence(IConfiguration)` | Persistence | `AddDbContext` (Npgsql, env-or-config connection string), scoped `IUnitOfWork` + repositories |
| `ConfigureApplication(IConfiguration)` | Application | Scoped `ICurrentUserService`; assembly scans for MediatR handlers, AutoMapper profiles, FluentValidators; `ValidationBehavior` pipeline; `GlobalExceptionHandler` + ProblemDetails; JWT bearer auth |

## 5. Request lifecycle (trace one call end-to-end)

```mermaid
sequenceDiagram
    participant C as Controller (API)
    participant M as MediatR + ValidationBehavior
    participant H as Handler (Application)
    participant R as Repository + UoW (Persistence)
    participant DB as PostgreSQL
    C->>M: mediator.Send(Create{Aggregate}Request)
    M->>M: FluentValidation validators (if any)
    alt validation fails
        M-->>C: ValidationException → GlobalExceptionHandler → 400/403 ProblemDetails
    else valid
        M->>H: Handle(request, ct)
        H->>H: factory-create aggregate / invoke behavior (invariants enforced, §3.1)
        H->>R: Create(aggregate) [tracked, audit stamped]
        H->>R: Commit(ct)
        R->>DB: SaveChangesAsync (single transaction)
        H-->>M: Result<Create{Aggregate}Response>
        M-->>C: Result
        C-->>C: HandleResult → 200 / 404 / 400
    end
```

Query path is identical minus writes/commit: handler → repo query (`AsNoTracking`, `Include`) → map → `Result` → `200`.

## 6. Recipe: add a new use case (copy this checklist)

For aggregate `X` and operation `DoX` (e.g. `PublishPost`):

1. **Domain** (only if new state/query needed): add behavior/invariant to aggregate `X` or a value object (§3.1), method to `IXRepository` (port first), enum under `Enums/X/` if needed. Never add EF/HTTP types here.
2. **Request**: `sealed record DoXRequest(...) : IRequest<Result<DoXResponse>>` in `Requests/X/`.
3. **Response**: `sealed record DoXResponse { ... }` in `Responses/X/` (DTO only — never return the entity).
4. **Validator**: `DoXValidator : AbstractValidator<DoXRequest>` in `Validators/X/` (skip only for parameterless queries).
5. **Mapper**: `DoXMapper : Profile` in `Mappers/X/` (Request→DTO fields, Aggregate→Response). Aggregates are built via factories/behavior (§3.1), never mapped into existence — the handler calls `X.Create(...)` / behavior methods with request values.
6. **Handler**: `internal class DoXHandler : IRequestHandler<DoXRequest, Result<DoXResponse>>` in `Handlers/X/`; inject ports + `IMapper` only; load-or-create aggregate → invoke behavior → `await _unitOfWork.Commit(ct)` → dispatch raised domain events (§10.1).
7. **Controller action**: thin method in `XController` — `[HttpPost]` etc., `[Authorize]`/`[AllowAnonymous]`, `ProducesResponseType`, `mediator.Send` → `HandleResult`. No logic.
8. **Persistence**: implement new repo method in `Repositories/` (respect `AsNoTracking` for reads, audit stamps for writes); add `IEntityTypeConfiguration<X>` in `Mappings/` + EF migration if schema changed.
9. **DI**: register new repo in `Persistence/ServiceExtensions`; MediatR/validators/mappers are assembly-scanned — no manual registration needed. Never register services in `Program`/`Startup` directly (§4).
10. **Tests**: unit test handler (Moq ports, FluentAssertions, verify `Commit` once) + validator tests; integration test via `IntegrationTestBase` if HTTP/DB behavior matters. Mirror existing `Unit/Handlers/X/`, `Unit/Validators/X/` folders.

Worked example (generic): `CreatePost` = `Requests/Post/CreatePostRequest.cs` → `Handlers/Post/CreatePostHandler.cs` (factory-creates `Post` with `Slug.Create(...)` + owner id from `ICurrentUserService`, resolves tags via the `TagResolver` domain service (§3.1), commits, dispatches events) → `Validators/Post/CreatePostValidator.cs` → `Mappers/Post/CreatePostMapper.cs` (Aggregate→Response only) → `Responses/Post/CreatePostResponse.cs` → `PostsController.Create`.

## 7. Cross-cutting concerns

| Concern | Where | How |
|---|---|---|
| Validation | `Shared/Behavior/ValidationBehavior.cs` | Runs all `IValidator<TRequest>` in parallel; throws `ValidationException` → handler never runs on invalid input |
| Expected errors | `Shared/Errors/*` + `FluentResults.Result<T>` | Handlers return `Result.Fail(new EntityNotFoundError(...))` etc.; `BaseController` maps to 404/400. (Some reference code returns `default`/null instead — §9; prefer typed errors in new code.) |
| Unexpected errors | `Shared/Exceptions/GlobalExceptionHandler.cs` | `IExceptionHandler` → ProblemDetails (RFC 7807); validation → 400 (or 403 if any error code `Forbidden`), `errors[]` extension |
| Domain invariant violations | Aggregates/value objects throw `DomainException` (§3.1) | `GlobalExceptionHandler` maps it to 400 (invalid state transition) or 409 (conflict) ProblemDetails — never 500; handlers do not catch it for expected flows (use `Result.Fail` typed errors instead) |
| AuthN | `Application/Services/ServiceExtensions` | JWT bearer, `RequireHttpsMetadata=false` (dev only — enable in prod), issuer/audience/signing-key validation |
| AuthZ | Controllers + query handlers | Role attributes at edge; data visibility (own vs published vs all) in handlers |
| Current user | `Services/CurrentUserService` | `IHttpContextAccessor` → `ClaimsPrincipal`; `GetCurrentUserId()` parses `NameIdentifier` Guid |
| Logging | Serilog (`Program`, `Startup`, controllers/handlers) | Structured templates; log at controller edge + fatal at host |
| API versioning/docs | `Startup` (or `Program` minimal hosting) | Asp.Versioning (URL+header), Swagger + XML comments, health `/hc` + `/readiness` |
| Config/secrets | `appsettings*.json` + env | `PG*`, `ISSUER_SIGNING_KEY` env override config; connection string fallback chain in Persistence DI |
| Localization | `Shared/Resources/SharedResources.cs`, culture set in `Program` | Marker class for `IStringLocalizer` |

## 8. Testing strategy

- **Unit** (`Tests/Unit/`): xUnit + Moq + FluentAssertions. Handler tests mock ports/`IMapper`, assert `Result.IsSuccess`, side effects (e.g. `AuthorId` stamped), and `Verify(Commit, Once)`. Validator tests assert specific failures. Controller tests mock `IMediator`. Mapper tests validate AutoMapper profiles. No DB, no HTTP.
- **Integration** (`Tests/Integration/`): `WebApplicationFactory<Program>` (`CustomWebApplicationFactory`) with DbContext swapped to a **Testcontainers PostgreSQL** (`postgres:18-alpine`, `pg_isready` wait) and `TestAuthHandler` replacing JWT (`X-Test-Admin: true` header → Admin). One shared container per collection (`IntegrationTestCollection`/`IntegrationTestDatabaseFixture`) — never one container per test class (Docker network collisions). `Respawn` truncates all tables (except `__EFMigrationsHistory`) before each test; schema comes from real migrations applied by the host pipeline (§4.2). Tests opt in with `[Collection(IntegrationTestCollection.Name)]`.
- **CI**: `ci.yml`/`pr-check.yml` run `dotnet restore/build/test` on the solution (keep the workflow SDK version aligned with the projects' `TargetFramework`). Docker image via `auto-tag.yml` (version from csproj `<Version>`) → `cd.yml` (GHCR `latest` + version tags).

## 9. Known warts — do not copy blindly into new projects

1. **Legacy anemic entities in older code**: pre-existing POCO entities without behavior. New aggregates follow §3.1 (rich model); refactor legacy entities opportunistically when touched — do not add new anemic entities.
2. **Inconsistent not-found handling**: some handlers return `Result<T>?`/`default` (null) and controllers null-check `Value`; others should return `Result.Fail(EntityNotFoundError)`. New code: always typed `Result<T>` + typed error, never null.
3. **Response DTOs flatten types**: dates/status as `string?` loses type safety. Prefer `DateTimeOffset?`/enum in responses.
4. **Soft-delete stamp, hard delete**: `BaseRepository.Delete` sets `DateDeleted` then `Remove()`s. Pick one: real soft-delete (query filter) or hard delete.
5. **`ICurrentUserService.CurrentUser` leaks `ClaimsPrincipal`** into Domain port. Prefer `Guid UserId` + `bool IsInRole` only.
6. **Hardcoded DLL `HintPath` references** in csproj files — replace with `PackageReference` in new projects.
7. **Legacy hosting + auto-migrate on boot**: class-based `Program`/`Startup` with `WebHost.CreateDefaultBuilder` is fine but dated (prefer minimal hosting, §4.3); auto-migrate in the pipeline is unsafe for scaled-out/multi-instance deploys — use a migration job/release step there.
8. **Permissive CORS** (`AllowAnyOrigin/Method/Header`) and `RequireHttpsMetadata=false`, sample signing key in Dev settings — tighten for production.
9. **Duplicated related-aggregate resolution** across handlers (e.g. resolve-or-create tags in both create and update) — extract a shared application service when adding a third caller.
10. **No pagination** on list queries, **missing `CancellationToken`** on some controller actions — include `ct` everywhere in new code.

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
- `IUnitOfWork.Commit()` remains the single transactional boundary. Outbox rows,
  saga state changes join that transaction; (in-process) domain-event dispatch
  happens strictly after it (§10.1) — never publish to a broker inside the transaction.
- Delivery is **at-least-once** end-to-end. Every consumer/handler must be
  **idempotent** (dedupe by `EventId`/`MessageId`); every publisher must tolerate duplicates.
- Events are **immutable contracts**: version them (`EventType` + `SchemaVersion`),
  never rename/repurpose fields; add new fields as optional, bump version to change meaning.
- Correlation flows everywhere: `CorrelationId` (one business operation) +
  `CausationId` (the event/command that caused this one) on every message.

### 10.1 Domain events (in-process) — the prerequisite for everything else

**Trigger:** side effects within the same service (audit, cache invalidation,
read-model updates, notifications) that must run after a successful commit.

**Placement:** event types in Domain (`Domain/Events/` or `Entities/{Aggregate}/Events/`);
dispatch in Application; zero new projects/packages (MediatR already present).

```csharp
// Domain/Events/IDomainEvent.cs — marker + envelope metadata
public interface IDomainEvent : INotification
{
    Guid EventId { get; }
    DateTimeOffset OccurredAt { get; }
    Guid CorrelationId { get; }
}

// Domain/Entities/Post/Events/PostPublished.cs
public sealed record PostPublished(Guid PostId, Guid AuthorId, DateTimeOffset DatePublish)
    : IDomainEvent
{
    public Guid EventId { get; init; } = Guid.NewGuid();
    public DateTimeOffset OccurredAt { get; init; } = DateTimeOffset.UtcNow;
    public Guid CorrelationId { get; init; }
}

// Domain/Entities/BaseEntity.cs — aggregate collects events until dispatched
public abstract class BaseEntity
{
    private readonly List<IDomainEvent> _domainEvents = [];
    public IReadOnlyCollection<IDomainEvent> DomainEvents => _domainEvents;
    protected void Raise(IDomainEvent e) => _domainEvents.Add(e);
    public void ClearDomainEvents() => _domainEvents.Clear();
    // ... Id, DateCreated, DateUpdated, DateDeleted as in §3
}

// Application/Handlers/Post/PublishPostHandler.cs (sketch)
public async Task<Result<PublishPostResponse>> Handle(PublishPostRequest request, CancellationToken ct)
{
    var post = await _postRepository.GetPostWithAuthor(request.Id, ct);
    if (post is null) return Result.Fail(new EntityNotFoundError($"Post {request.Id} not found."));
    post.Publish(); // entity raises PostPublished internally
    _postRepository.Update(post);
    await _unitOfWork.Commit(ct);                       // 1. persist first
    await _mediator.Publish(post.DomainEvents, ct);     // 2. then dispatch in-process
    post.ClearDomainEvents();
    return _mapper.Map<PublishPostResponse>(post);
}

// Application/Handlers/Post/PostPublishedHandler.cs — one INotificationHandler per event
internal class PostPublishedHandler : INotificationHandler<PostPublished>
{
    public Task Handle(PostPublished notification, CancellationToken ct) { /* audit/cache/etc. */ return Task.CompletedTask; }
}
```

Rules:
- **Dispatch after commit, never before.** If dispatch must be atomic with the
  write, you need the outbox (§10.2) — in-process publish is best-effort.
- Handlers for domain events live in Application (`Handlers/{Aggregate}/`), are
  `internal`, and must be idempotent + fast (they run on the request thread).
  Slow/failable work belongs behind the outbox/broker (§10.2–§10.3).
- Entities raise events from behavior methods (`Publish()`, `Rename()`), not from
  property setters — aggregates expose behavior methods only (§3.1).
- A failing notification handler must not fail the already-committed request:
  log + swallow (or record for retry), never roll back.

**Tests:** unit-test that the handler raises the expected event and that
`INotificationHandler`s run after `Commit` (verify call order with Moq `Callback`/
`Verify`); integration-test the observable side effect (e.g. audit row written).

### 10.2 Transactional outbox + message broker

**Trigger:** other services/processes must reliably react to changes (integration
events), where "DB committed but message lost" is unacceptable.

**Packages:** broker client — MassTransit (recommended: abstractions over
RabbitMQ/Kafka/Azure Service Bus) *or* a thin hand-rolled publisher over
RabbitMQ.Client / Confluent.Kafka. Testcontainers modules:
`Testcontainers.RabbitMq` / `Testcontainers.Kafka` (or MassTransit's in-memory
test harness for unit-level tests — still keep one real-broker integration test).

**Schema** (EF migration in Persistence; table owned by the writing service):

```sql
CREATE TABLE outbox_messages (
    id              uuid PRIMARY KEY,          -- == EventId, dedupe key downstream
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
{Project}.Api.Domain/Interfaces/           IOutboxWriter port (Application depends on this, never on EF)
{Project}.Contracts/Events/                  integration-event contracts (§10.3) — payload types
{Project}.Api.Persistence/Context/           OutboxMessage entity + OutboxMessageConfiguration
{Project}.Api.Persistence/Repositories/      OutboxRepository (enqueue + fetch pending)
{Project}.Api.Persistence/Workers/           OutboxRelayService : BackgroundService (publisher loop)
{Project}.Api.API/Program.cs|Startup.cs      host the relay worker (§4: register BackgroundService only)
```

```csharp
// Domain/Interfaces/IOutboxWriter.cs — port (Application depends on this, never on EF)
public interface IOutboxWriter
{
    void Enqueue<TEvent>(TEvent integrationEvent, Guid aggregateId, CancellationToken ct = default)
        where TEvent : IIntegrationEvent;
}

// Persistence/Repositories/OutboxRepository.cs — writes in the SAME DbContext/transaction
public class OutboxRepository(AppDbContext context) : IOutboxWriter
{
    public void Enqueue<TEvent>(TEvent e, Guid aggregateId, CancellationToken ct = default)
        where TEvent : IIntegrationEvent =>
        context.OutboxMessages.Add(new OutboxMessage
        {
            Id = e.EventId, AggregateType = typeof(TEvent).Name, AggregateId = aggregateId,
            EventType = typeof(TEvent).Name, SchemaVersion = e.SchemaVersion,
            Payload = JsonSerializer.Serialize(e), CorrelationId = e.CorrelationId,
            CausationId = e.CausationId, OccurredAt = e.OccurredAt
        });
    // FetchPending(batch): SELECT ... WHERE processed_at IS NULL ORDER BY occurred_at FOR UPDATE SKIP LOCKED
}

// Application handler — enqueue BEFORE Commit so both rows land atomically:
_postRepository.Update(post);
_outboxWriter.Enqueue(new PostPublishedIntegrationEvent(...), post.Id, ct);
await _unitOfWork.Commit(ct);   // aggregate + outbox row commit together, or not at all

// Persistence/Workers/OutboxRelayService.cs — BackgroundService, separate scope per poll
protected override async Task ExecuteAsync(CancellationToken stoppingToken)
{
    while (!stoppingToken.IsCancellationRequested)
    {
        using var scope = _scopeFactory.CreateScope();
        var repo = scope.ServiceProvider.GetRequiredService<IOutboxRepository>();
        foreach (var msg in await repo.FetchPending(50, stoppingToken))
        {
            try { await _publisher.PublishAsync(msg, stoppingToken); await repo.MarkProcessed(msg.Id, stoppingToken); }
            catch (Exception ex) { await repo.RecordFailure(msg.Id, ex.Message, stoppingToken); /* backoff */ }
        }
        await Task.Delay(pollInterval, stoppingToken);
    }
}
```

Rules:
- The relay runs **outside** request transactions, in its own scope, polling with
  `FOR UPDATE SKIP LOCKED` (safe with multiple relay instances) or `LISTEN/NOTIFY`
  for low latency. Publish-then-mark-processed gives at-least-once: a crash between
  the two re-publishes — consumers dedupe (§10.3). Never mark before publish.
- Cap `attempts`; after N failures move to a dead-letter state (`processed_at` set +
  `last_error`, or a `dead_letter` flag) and alert — do not retry forever.
- Payload is the **integration-event contract** (§10.3), not the domain event and
  not the entity. Serialize explicitly; never serialize EF entities.
- Register the worker in the host (§4) as `AddHostedService<OutboxRelayService>()`;
  the worker itself lives in Persistence/Infrastructure and depends only on Domain ports + broker client.

**Tests:** Testcontainers with real PostgreSQL + real broker: handler commits →
relay publishes → consumer receives exactly-once-effect (dedupe). Failure test:
kill publisher mid-batch, assert re-delivery + dedupe. Unit-test `Enqueue` mapping.

### 10.3 Integration events & consumers (event-driven architecture)

**Trigger:** services react to each other's facts asynchronously (the EDA half of §10.2).

**Contract rules** (events live in a shared contracts location — a
`{Project}.Contracts` project referenced by publishers/consumers, or duplicated
per service with schema tests; never reference another service's Domain/Application):

```csharp
// Contracts/Events/PostPublishedIntegrationEvent.cs
public sealed record PostPublishedIntegrationEvent(
    Guid EventId, Guid CorrelationId, Guid? CausationId,
    DateTimeOffset OccurredAt, int SchemaVersion,
    Guid PostId, Guid AuthorId, DateTimeOffset DatePublish) : IIntegrationEvent;
```

- Past-tense names (`PostPublished`, `TagCreated`), immutable, versioned
  (`SchemaVersion` int; additive optional fields only within a version).
- Carry ids + facts consumers need; never carry behavior, never leak internal
  entity shapes. Consumers must tolerate unknown fields and missing optional ones.

**Consumer sketch** (MassTransit shown; hand-rolled = same shape over your client):

```csharp
// Application/Consumers/PostPublishedConsumer.cs
public class PostPublishedConsumer(IProcessedMessageStore store, IUnitOfWork uow, ...)
    : IConsumer<PostPublishedIntegrationEvent>
{
    public async Task Consume(ConsumeContext<PostPublishedIntegrationEvent> ctx)
    {
        var e = ctx.Message;
        if (await store.AlreadyProcessed(e.EventId, ctx.CancellationToken)) return; // dedupe
        // ... apply effect in ONE transaction with the dedupe marker:
        store.MarkProcessed(e.EventId);
        await uow.Commit(ctx.CancellationToken);
    }
}
```

**Dedupe store schema** (per consuming service, same DB as its aggregates):

```sql
CREATE TABLE processed_messages (
    event_id uuid PRIMARY KEY, processed_at timestamptz NOT NULL, consumer varchar(255) NOT NULL
);
```

Rules:
- Consumer effect + dedupe marker commit in **one transaction** — that is what
  makes at-least-once delivery effectively-once.
- Consumers are idempotent even beyond dedupe (upserts, natural-key checks):
  redelivery after dedupe-row loss must still be safe.
- Ordering: assume **no global order**; design effects to be order-tolerant or
  sequence per aggregate (`AggregateId` + monotonic `Sequence`/version check).
- Poison messages: bounded retries with backoff → dead-letter queue + alert; never
  infinite redelivery. Log `EventId`/`CorrelationId` on every consume.
- In-process notifications (§10.1) stay for same-service reactions; integration
  events (§10.3) are only for cross-service facts. Do not publish domain events
  directly to the broker.

**Tests:** consumer unit tests (duplicate delivery = no-op; out-of-order safe);
Testcontainers broker integration test (publish → consume → assert effect once);
contract tests pinning serialized payload shape per `SchemaVersion`.

### 10.4 Saga / process manager

**Trigger:** a business workflow spans aggregates/services with multiple steps,
waiting states, timeouts, or compensations (e.g. publish → notify → index →
archive). Two styles — pick per workflow:

| Style | Owner | Use when |
|---|---|---|
| **Orchestration (process manager)** | One service owns saga state, sends commands, reacts to replies/events, enforces timeouts | Workflow needs a clear owner, visibility, and compensation sequencing |
| **Choreography** | Each service reacts to events (§10.3), no central state | Simple linear flows, few participants, no compensation complexity |

**Orchestrated process-manager sketch** (MassTransit saga shown; hand-rolled =
same state machine over your broker + a saga table):

```
{Project}.Api.Application/Sagas/PublishPostSaga.cs        state machine / process manager
{Project}.Api.Application/Sagas/PublishPostSagaData.cs    persisted state (POCO)
{Project}.Api.Persistence/Mappings/PublishPostSagaDataMapping.cs
{Project}.Api.Persistence/Context/AppDbContext.cs         DbSet<PublishPostSagaData> + saga repo
```

```csharp
// Application/Sagas/PublishPostSagaData.cs
public class PublishPostSagaData : SagaStateMachineInstance
{
    public Guid CorrelationId { get; set; }          // == PostId (natural correlation)
    public string CurrentState { get; set; } = "";
    public Guid PostId { get; set; }
    public int RetryCount { get; set; }
    public DateTimeOffset? Deadline { get; set; }    // timeout enforcement
}

// Application/Sagas/PublishPostSaga.cs (MassTransit StateMachine sketch)
public class PublishPostSaga : MassTransitStateMachine<PublishPostSagaData>
{
    public State AwaitingIndexing { get; private set; }
    public State Completed { get; private set; }
    public State Faulted { get; private set; }
    public Event<PublishPostRequested> PublishRequested { get; private set; }
    public Event<PostIndexed> PostIndexed { get; private set; }
    public Event<IndexingFailed> IndexingFailed { get; private set; }

    public PublishPostSaga()
    {
        InstanceState(x => x.CurrentState);
        Event(() => PublishRequested, x => x.CorrelateUsingSagaData(ctx => ctx.Message.PostId));
        Initially(When(PublishRequested)
            .Then(ctx => { ctx.Saga.PostId = ctx.Message.PostId; ctx.Saga.Deadline = DateTimeOffset.UtcNow.AddMinutes(5); })
            .Send(new Uri("queue:indexing"), ctx => new IndexPostCommand(ctx.Saga.PostId)) // command out via outbox/broker
            .TransitionTo(AwaitingIndexing));
        During(AwaitingIndexing,
            When(PostIndexed).TransitionTo(Completed).Finalize(),
            When(IndexingFailed)
                .Then(ctx => ctx.Saga.RetryCount++)
                .If(ctx => ctx.Saga.RetryCount < 3,
                    s => s.Send(new Uri("queue:indexing"), ctx => new IndexPostCommand(ctx.Saga.PostId)))
                .Otherwise(s => s.TransitionTo(Faulted).Finalize()));
    }
}
```

Hand-rolled equivalent (no MassTransit): a `ProcessManager` class with
`HandleAsync(event)` → load saga by `CorrelationId` → switch on `(state, event)` →
mutate state → send next command via outbox (§10.2) → save saga + outbox in one
`Commit`. The state machine shape is identical; only the plumbing differs.

Rules:
- **Saga state is persisted** in the owning service's DB, updated in the same
  transaction as any outbox command it emits. Saga handlers are idempotent
  (duplicate events = no-op transitions) and concurrency-safe (optimistic
  concurrency token / row version on saga row; retry on conflict).
- **Commands, not events, between saga steps** (`IndexPostCommand`); **events**
  report facts back (`PostIndexed`). Compensations are explicit reverse commands
  (`UnindexPost`) — design them before the happy path.
- **Timeouts are first-class**: store `Deadline`, schedule a timeout message
  (broker delayed delivery / saga scheduler), transition to `Faulted` + compensate on expiry.
- Choreography alternative: no saga class — each step is a §10.3 consumer reacting
  to the previous event and publishing the next. Acceptable only while the flow
  stays linear and compensation-free; migrate to orchestration when it grows.
- Never hold a DB transaction open across saga steps; each step is its own commit.

**Tests:** state-machine unit tests (every `(state,event)` pair incl. duplicates
and timeouts); Testcontainers integration test driving the full flow with a fake
participant; compensation test (failure at step N undoes steps < N).

### 10.5 Event sourcing

**Trigger (only):** audit/replay/projection-rebuild is a core requirement
(regulatory audit, temporal queries, rebuilding read models). Highest cost in
this section — schema/versioning discipline is forever. If you only need
"notify others" or "audit log", use §10.1–§10.3 instead.

**What changes:** the event store becomes the source of truth; aggregates are
rehydrated by replaying their events; current-state tables become **projections**
(read models) built by event handlers. CQRS read/write split (§0) becomes mandatory.

**Schema** (PostgreSQL event store — one table, append-only):

```sql
CREATE TABLE events (
    stream_id    varchar(255) NOT NULL,       -- aggregate id, e.g. post Guid as string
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
{Project}.Api.Domain/Entities/{Aggregate}/Events/   domain events (now the persisted truth)
{Project}.Api.Domain/Interfaces/IEventStore.cs      port: Append / Load / ReadAll
{Project}.Api.Persistence/EventStore/               EF/Postgres IEventStore adapter + EventRecord mapping
{Project}.Api.Application/Projections/              read-model builders (event → query tables)
{Project}.Api.Application/Handlers/{Aggregate}/     load aggregate → apply → append (expected version)
```

```csharp
// Domain/Interfaces/IEventStore.cs
public interface IEventStore
{
    Task AppendAsync(string streamId, string streamType, long expectedVersion,
                     IReadOnlyCollection<IDomainEvent> events, CancellationToken ct);
    Task<IReadOnlyList<IDomainEvent>> LoadAsync(string streamId, CancellationToken ct);
    Task<IReadOnlyList<IDomainEvent>> ReadAllAsync(long fromVersion, CancellationToken ct); // projections/replay
}

// Domain/Entities/Post/Post.cs — event-sourced aggregate (sketch)
public sealed class Post : AggregateRoot
{
    public string Title { get; private set; } = "";
    public Status Status { get; private set; }
    public long Version { get; private set; }   // last applied stream version

    public void Publish(DateTimeOffset when) => Apply(new PostPublished(Id, when));
    private void Apply(PostPublished e) { Status = Status.Published; Version++; Raise(e); }
    private void When(IDomainEvent e) { switch (e) { case PostPublished p: Apply(p); break; /* ... */ } } // private: only Rehydrate replays
    public static Post Rehydrate(IEnumerable<IDomainEvent> history)
    {
        var post = new Post();
        foreach (var e in history) post.When(e);
        post.ClearDomainEvents();
        return post;
    }
}

// Application handler — optimistic concurrency via expectedVersion:
var post = Post.Rehydrate(await _eventStore.LoadAsync(id.ToString(), ct));
post.Publish(DateTimeOffset.UtcNow);
await _eventStore.AppendAsync(id.ToString(), "Post", post.Version - post.DomainEvents.Count,
                              post.DomainEvents, ct); // throws on concurrent write → map to 409
```

Rules:
- **Append is atomic + concurrency-checked**: `(stream_id, version)` PK +
  expected-version check; conflicts surface as 409 Conflict, never silent overwrite.
- **Upcasting, not rewriting**: old payloads stay; readers upcast
  `schema_version N → N+1` on load. Never edit stored events.
- **Snapshots** when streams grow long: persist aggregate state at version V,
  replay only `> V`. Snapshot table is a cache — events remain truth.
- **Projections are disposable**: query handlers read projection tables (§3
  repositories now read projections, not aggregates); rebuild = replay
  `ReadAllAsync(0)` into fresh tables. Projection handlers are §10.3-style
  idempotent consumers of the store's own events (checkpoint per projection).
- Publishing integration events from an event-sourced aggregate still goes
  through the outbox (§10.2): append events + outbox row in one transaction
  (same DbContext), relay publishes after.
- Migration path from §3 state: dual-write period (save state + append events),
  backfill events from current rows, cut reads to projections, then drop state tables.

**Tests:** aggregate replay tests (given history → expected state); concurrency
test (two writers, one wins, other gets conflict); projection rebuild test
(delete projection tables → replay → identical query results); upcaster tests per version.

### 10.6 Microservices

**Trigger:** independent deploy/scale/team ownership per bounded context — not
"the monolith feels big". Splitting is an organizational decision with a
distributed-systems price; the layering (§2–§4) is reused unchanged per service.

**Split rules:**
- **Seam = bounded context / aggregate cluster**, never technical layers. In this
  blueprint's example domain: content (`Post`/`Tag`) vs Identity (already external
  via JWT) are natural seams; `Post` and `Tag` usually stay together (same context).
- **Database per service**: no shared DB, no cross-service joins/FKs. Cross-service
  reads go through APIs or locally-replicated projections fed by §10.3 events.
- **Integration only via §10.2/§10.3** (outbox + integration events) for facts,
  synchronous APIs only for queries that need immediate answers (with timeouts,
  circuit breaking, and a fallback). Never distributed transactions (no 2PC/XA).
- **Each service is a full §2 solution**: own `Domain/Application/Persistence/API/Tests`,
  own migrations, own CI/CD, own health/readiness endpoints (§4.2). Shared code
  limited to a small `Contracts` project (§10.3) — never share Domain/Application.
- **Auth stays token-based**: services validate JWTs from the same external
  identity authority (§3); no service calls another to "check the token".
  Propagate `CorrelationId` in headers/messages across every hop.
- **Strangler migration**: extract one context at a time behind the gateway/API
  facade; dual-publish events during cutover; keep the monolith's handlers as
  consumers of the extracted service's events until reads/writes fully move.

**Per-service target shape** (identical to §2, plus messaging):

```
{Service}.Api.Domain/          aggregates, domain events (§10.1), ports
{Service}.Api.Application/     CQRS handlers, projections (§10.5), sagas (§10.4), consumers (§10.3)
{Service}.Api.Persistence/     EF adapter, outbox (§10.2), event store (§10.5), saga store (§10.4)
{Service}.Api.API/             Program/Startup (§4) + OutboxRelay + consumer hosted services
{Service}.Contracts/           integration-event contracts only (§10.3)
{Service}.Api.Tests/           unit + Testcontainers (Postgres + broker) (§8)
```

**Infrastructure:** see §13 (System & Infrastructure Blueprint) — K8s manifests,
gateway/ingress, S3-compatible storage, broker operations, observability, IaC,
and CI/CD for the multi-service system. docker-compose per service for local
dev; compose the full system only at the repo/system level (§13.9).

**Tests:** per-service suites as in §8/§10.1–§10.5, plus consumer-driven contract
tests between publisher and consumer services (payload shape per `SchemaVersion`).

### 10.7 Combined target shape & adoption checklist

```
Service/
  Domain/         aggregates + behavior, domain events (§10.1), ports (IEventStore §10.5)
  Application/    commands/queries + handlers, projections (§10.5), process managers (§10.4),
                  event consumers (§10.3), IOutboxWriter port (§10.2)
  Persistence/    EF adapter, outbox + relay (§10.2), event store (§10.5), saga store (§10.4),
                  processed-messages dedupe (§10.3)
  API/            Program/Startup (§4), hosted relay/consumers, thin controllers (§4.4)
  Contracts/      integration events only (§10.3) — omit while single-service
  Tests/          unit + Testcontainers: Postgres always, broker when messaging (§8)
```

Adoption checklist (in order; stop at the step your need actually requires):
- [ ] §10.1 Domain events raised by entities, dispatched after `Commit`, handlers idempotent.
- [ ] §10.2 Outbox table + writer port + relay worker + broker client; aggregate+outbox atomic.
- [ ] §10.3 Versioned integration-event contracts; consumers dedupe via `processed_messages` in the same transaction as their effect.
- [ ] §10.4 Saga/process-manager (or choreography) with persisted state, compensations, timeouts, idempotent transitions.
- [ ] §10.5 Event store + rehydration + projections + snapshots + upcasters — only with a replay/audit requirement.
- [ ] §10.6 Service split per bounded context: DB per service, Contracts project, JWT-only auth coupling, strangler migration.
- [ ] Every hop propagates `CorrelationId`/`CausationId`; every consumer tolerates duplicates and out-of-order delivery; dead-letter + alerting on poison messages.

## 11. Tech stack (reference versions)

- Runtime: .NET 10 (`net10.0`), ASP.NET Core controllers, C# nullable + implicit usings.
- CQRS/mediator: MediatR 12.4.1 · Validation: FluentValidation 11.9.2 · Mapping: AutoMapper 13.0.1 · Results: FluentResults 3.16.0.
- Persistence: EF Core 10 + Npgsql (PostgreSQL), explicit `IEntityTypeConfiguration<T>` mappings, migrations.
- API: Asp.Versioning 8.1, Swashbuckle 6.6.2 (Swagger), Serilog 4, health checks, NodaTime (optional).
- Auth: JWT bearer (`Microsoft.AspNetCore.Authentication.JwtBearer`), external identity authority (issuer/audience via config), roles such as `Admin`/`User`.
- Tests: xUnit 2.5.3, Moq, FluentAssertions, `Microsoft.AspNetCore.Mvc.Testing`, Testcontainers.PostgreSql 3.9, Respawn 6.2.
- Delivery: multi-stage Dockerfile, docker-compose (app + `postgres:16-alpine`), GitHub Actions CI → auto-tag → GHCR image.
- Optional (§10): MassTransit (RabbitMQ/Kafka/Service Bus) or RabbitMQ.Client/Confluent.Kafka · `Testcontainers.RabbitMq`/`Testcontainers.Kafka` · PostgreSQL event store (§10.5, no extra package).
- Platform (§13): Kubernetes + Helm/Kustomize · ingress/Gateway API · S3-compatible object storage (AWS S3 in prod; Adobe S3Mock locally) · Terraform or Pulumi · OpenTelemetry + Prometheus/Grafana/Loki (or cloud equivalents) · GitHub Actions → GHCR/registry → GitOps (Argo CD/Flux) or pipeline deploy. Copy-ready manifests: `references/`; runnable proof: `reference-impl/` (see header note).

## 12. Agent checklist (apply on every task in projects using this blueprint)

- [ ] Respect dependency direction (§2); Domain stays dependency-free.
- [ ] Keep the host split (§4): `Program` = process only, `Startup`/registration = DI delegation only, pipeline order preserved; never register layer services inline in the host.
- [ ] New use case follows the §6 slice recipe; controller stays thin; handler ends writes with `Commit`.
- [ ] New errors are typed `FluentResults.Error`s returned via `Result<T>` — never null/`default`, never throw for expected failures.
- [ ] Validation via `AbstractValidator` + pipeline behavior; unexpected exceptions only via `GlobalExceptionHandler`.
- [ ] Reads: `AsNoTracking` + `CancellationToken` everywhere; writes stamp audit fields via repository.
- [ ] Secrets from env/config only; no connection strings/keys in code.
- [ ] Tests: unit for handler/validator logic; Testcontainers integration for HTTP+DB paths; shared-container collection pattern.
- [ ] Offer the §10 options (domain events, outbox, EDA consumers, saga, event sourcing, microservices) with trade-offs and implement the developer's selection in the §10.7 adoption order; keep `Commit` as the transactional boundary (outbox/saga rows join it, broker publishing never does).
- [ ] For multi-service systems, apply §13: every service deployable via K8s manifests with probes/HPA/resources, secrets out of git, gateway in front, S3 behind a Domain port, broker/DB operated per §13.4, telemetry + SLO alerts wired, IaC + CI/CD with rollback.

## 13. System & Infrastructure Blueprint — many microservices, databases, broker, Kubernetes, S3

§0–§12 define how one service is built. This section defines how a **complete
system** of many such services is run: topology, Kubernetes deployment, gateway,
data/broker/storage operations, secrets, observability, IaC, CI/CD, resilience,
security, and local development. It applies when the developer selects the
microservices option (§10.6); a single-service deployment uses only §13.8 (CI/CD)
and §13.9 (local compose) subsets.

**Reference topology**

```mermaid
flowchart TD
    CLIENT["Clients / browsers"] --> GW["API Gateway / Ingress<br/>TLS · routing · rate limit · auth pass-through"]
    GW --> SVC1["Service A<br/>API · Application · Domain · Persistence"]
    GW --> SVC2["Service B<br/>API · Application · Domain · Persistence"]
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
- **No service reaches another service's database, bucket prefix, or internal
  queues.** Cross-service facts flow only via §10.2/§10.3 (broker) or versioned
  synchronous APIs through the gateway (§13.3).
- **Every service is independently deployable and scalable** (§13.2): own image,
  own manifests, own DB, own migrations, own health/readiness (§4.2).
- **Configuration is environment-injected, secrets are never in git** (§13.5);
  the same image runs in every environment (12-factor).
- **Every hop is observable**: `CorrelationId` (§10) propagates HTTP → MediatR →
  outbox → broker → consumer → logs/traces (§13.6).

### 13.1 Repository & environment layout

```
system-root/
├── services/
│   ├── service-a/            # full §2 solution (Domain/Application/Persistence/API/Tests/Contracts)
│   └── service-b/            # ...
├── infra/
│   ├── terraform/            # §13.7 — cluster, networks, DBs, broker, buckets, DNS, IAM
│   ├── k8s/
│   │   ├── base/             # shared: namespace, gateway, cert-manager, observability (§13.2–§13.3, §13.6)
│   │   └── services/
│   │       ├── service-a/    # Deployment/Service/HPA/Ingress-or-HTTPRoute per service
│   │       └── service-b/
│   └── environments/         # dev.yaml / staging.yaml / prod.yaml values (non-secret)
├── .github/workflows/        # per-service CI + system CD (§13.8)
└── docker-compose.yml        # §13.9 — full local system (gateway optional locally)
```

Environments: `dev` → `staging` → `prod`, promoted by image tag (§13.8), never by
rebuilding. Each environment gets its own namespace(s), databases, broker
vhost/topic namespace, and bucket prefixes — no shared mutable state between envs.

### 13.2 Kubernetes deployment (per service)

Package with **Helm** (one chart, per-service values) or **Kustomize**
(base + overlays). Required objects per service:

| Object | Rules |
|---|---|
| `Deployment` | Image from registry by immutable tag (§13.8); `replicas` ≥ 2 in prod; resource `requests`/`limits` (CPU/memory) always set; run as non-root (matches Dockerfile `USER $APP_UID`); rolling update strategy |
| Probes | `livenessProbe` → `/hc` (§4.2, all checks); `readinessProbe` → `/readiness` (`self` checks only) so unready pods leave rotation without being killed |
| `Service` | `ClusterIP` internally; headless only for stateful sets you operate yourself |
| `HorizontalPodAutoscaler` | CPU/memory (or custom metrics) with sane min/max; scale-to-zero only for non-critical dev services |
| `Ingress` or `HTTPRoute` | Only via the gateway (§13.3); per-service host/path rules in the service's values |
| `ConfigMap` | Non-secret config (authority URL, audiences, bucket names, broker endpoints) — mounted or env-injected |
| `Secret` | DB passwords, broker credentials, signing keys — injected by external-secrets/CSI from the secret store (§13.5), never committed |
| `PodDisruptionBudget` | Min available during voluntary disruptions (node drains/upgrades) |
| NetworkPolicy | Default-deny; allow only gateway→service, service→own DB/broker/storage, service→broker peers |

Stateful infrastructure (PostgreSQL, broker) — two supported modes:
1. **Managed** (preferred): cloud RDS/Cloud SQL, Amazon MQ/MSK, Azure Service Bus,
   etc., provisioned by §13.7 Terraform. K8s only runs stateless services.
2. **In-cluster**: StatefulSets via operators (CloudNativePG for PostgreSQL,
   RabbitMQ/Kafka operators) with persistent volumes, automated backups (§13.4),
   and PodDisruptionBudgets. Acceptable for dev/small prod; you own upgrades.

Graceful shutdown: handle `SIGTERM` (ASP.NET Core does by default) — stop
readiness first, drain in-flight requests, finish outbox relay batches (§10.2),
then exit. Never `Kill` mid-commit; `terminationGracePeriodSeconds` must exceed
your longest request + relay poll.

### 13.3 API gateway / ingress

One entry point (cloud ALB/API Gateway, NGINX/Traefik ingress, or Gateway API
with Envoy/Istio) responsible for: TLS termination (cert-manager/ACME or cloud
certs), host/path routing to services, request size limits, rate limiting per
client/IP, and CORS at the edge (single policy, not per-service §4 permissive CORS).

Auth at the gateway is **pass-through validation only where cheap** (token
presence/expiry); authoritative JWT validation stays in each service (§3) so
services remain safe when called directly inside the cluster. Forward
`Authorization`, `X-Correlation-Id` (generate at edge if absent), and the
original `X-Api-Version` (§4.2) untouched. Gateway emits access logs + metrics
into §13.6. Internal service-to-service calls bypass the gateway (ClusterIP +
mTLS if a service mesh is adopted) but still propagate `CorrelationId`.

### 13.4 Data, broker & object-storage operations

**Databases (PostgreSQL per service, §10.6):** managed or operator-run (§13.2);
automated backups + point-in-time recovery; connection pooling (PgBouncer or
managed proxy) sized to `replicas × pool`; migrations run as a **release job**
before rollout (§9.7 — never auto-migrate from every replica); expand/contract
schema changes (additive first, remove later) so old/new versions coexist during deploys.

**Message broker (one org-wide choice):** RabbitMQ (task/event routing, DLQs),
Kafka (event streaming, replay, high throughput), or Azure Service Bus (managed
queues/topics). Operate per §10.2/§10.3 contracts: exchanges/topics per service
namespace, DLQs with alerting + replay tooling, retention sized to consumer lag,
schema discipline via `SchemaVersion` (§10.3) — a schema registry (Apicurio/Confluent)
is optional; the versioned contracts + consumer-driven contract tests (§8) are mandatory.

**Object storage (S3-compatible):** AWS S3 in prod; Adobe S3Mock locally
(`adobe/s3mock`, §13.9) and optionally in-cluster for dev. Rules:
- **Port + adapter:** Domain defines `IFileStorage` (put/get/delete/presign);
  Persistence/Infrastructure implements it over S3 (AWS SDK `AmazonS3` or
  S3Mock-compatible client). Application never references the SDK directly.
- **Bucket per service** (or strict prefix per service with bucket policies
  denying cross-service access); versioning + lifecycle rules (expire
  temp/orphan objects, transition cold data); server-side encryption at rest.
- **Access pattern:** services store metadata (key, content-type, owner) in their
  own DB (§10.2 outbox can announce `FileStored`); clients upload/download via
  **presigned URLs** minted by the owning service (short expiry) — bytes never
  proxy through the API. Validate content-type/size server-side on completion events.
- **Backups/DR:** bucket replication or cross-region backup per data criticality;
  DB PITR + broker retention are the recovery levers — document RPO/RTO per service.

### 13.5 Configuration & secrets

- **Non-secret config:** `appsettings.{Env}.json` defaults + K8s `ConfigMap`/env
  overrides (§4.5 layer extensions read `IConfiguration` — env vars win).
  Connection strings: prefer discrete env vars (`PGHOST`, `PGPORT`, … §3 Persistence)
  injected per environment over one opaque string.
- **Secrets:** cloud secret manager (AWS Secrets Manager, Azure Key Vault, GCP
  Secret Manager) or Vault, delivered via external-secrets operator / CSI driver
  into K8s `Secret`s. Signing keys (`ISSUER_SIGNING_KEY`), DB/broker passwords,
  and registry credentials live ONLY there. Rotation: dual-key windows for JWT
  signing; DB password rotation coordinated with pooler reload.
- **Never** commit secrets, sample keys in dev settings (§9.8), or bake them into
  images. CI scans for accidental secrets (gitleaks/trufflehog) on every PR.

### 13.6 Observability (traces, metrics, logs, SLOs)

- **Tracing:** OpenTelemetry SDK in each service (`System.Diagnostics.Activity`
  + OTel instrumentation for ASP.NET Core/EF/Npgsql/broker client); export to an
  OTel Collector → Tempo/Jaeger (traces) — `CorrelationId` (§10) is the trace
  context carrier across HTTP headers, MediatR, outbox payloads, and consumers.
- **Metrics:** Prometheus-compatible `/metrics` (or OTel metrics): RED per
  endpoint (rate/errors/duration), outbox pending count + oldest age (§10.2),
  consumer lag + DLQ depth (§10.3), saga stuck-age (§10.4), DB pool saturation,
  JVM-less runtime metrics (GC, thread pool). Dashboards per service (golden signals).
- **Logs:** structured JSON (Serilog §4.1) → Loki/Elastic/CloudWatch; every log
  line carries `CorrelationId`, service, version; no PII/secrets in logs.
- **SLOs & alerts:** per-service availability/latency SLOs with error-budget
  alerts (page on burn rate, ticket on slow burn); alerts on DLQ growth, outbox
  age breach, HPA saturation, probe failures, backup failures. Runbooks linked
  from every alert. Health endpoints (§4.2) feed both K8s probes and uptime checks.

### 13.7 Infrastructure as Code (Terraform / Pulumi)

Everything in §13.2–§13.5 is provisioned by code, per environment:
- **Modules:** network/VPC, K8s cluster (EKS/AKS/GKE or k3d/kind for local),
  managed Postgres per service, broker (managed or operator values), S3 buckets
  + policies + lifecycle (§13.4), DNS + certificates, IAM roles per service
  (least privilege: own DB, own bucket, own broker namespace), secret-manager entries.
- **State:** remote backend with locking (S3+DynamoDB, GCS, or Terraform Cloud);
  state per environment; PR plans reviewed like code; `apply` only from CI on merge.
- **Local parity:** `kind`/`k3d` + S3Mock + in-cluster or compose Postgres/broker
  (§13.9) mirror prod shapes (same images, same manifests) — no "works on compose,
  breaks on K8s" drift. Pin provider/chart versions; upgrade deliberately.

### 13.8 CI/CD & release strategy

Per-service pipeline (GitHub Actions or equivalent), triggered on merge to main:
1. **CI:** restore → build → unit tests (§8) → Testcontainers integration tests
   (Postgres + broker) → contract tests (§10.3) → `dotnet publish` → Docker image
   (multi-stage §2) → image scan (Trivy/Grype) → push to registry (GHCR/ECR/ACR)
   tagged with immutable version (git SHA + semver from csproj `<Version>`, §8 auto-tag pattern).
2. **CD:** update the environment's Helm/Kustomize values (or GitOps repo) to the
   new tag → Argo CD/Flux (or pipeline `kubectl apply`) syncs → **migration job**
   runs (§13.4 expand/contract) → rolling rollout with readiness gates (§13.2).
3. **Promotion:** dev → staging → prod by re-tagging the SAME image; prod requires
   manual approval (or progressive delivery: canary/Argo Rollouts with metric
   gates from §13.6, automatic rollback on SLO burn).
4. **Rollback:** redeploy previous tag (manifests are declarative — rollback =
   previous values); DB rollback only via backward-compatible migrations (§13.4),
   never by restoring dumps in prod without a rehearsed runbook.

Preview environments (per-PR namespaces with ephemeral DB/broker/bucket) are
recommended for services with heavy integration surfaces.

### 13.9 Local development (full system)

`docker-compose.yml` at the system root (§13.1) runs: gateway (optional locally —
direct service ports are fine), each service (built from its Dockerfile), one
PostgreSQL per service (or one instance, separate databases), the broker
(RabbitMQ/Kafka container), S3Mock (S3-compatible mock, §13.4), and optionally the
identity provider stub. Per-service compose files may exist for isolated work;
the root compose is the source of truth for "run the whole system".
Testcontainers (§8) remain the test-time equivalent — same images, no compose needed in CI.

### 13.10 Resilience & security baseline (all services)

- **Resilience:** timeouts on every outbound call (HTTP, DB, broker publish);
  bounded retries with jittered backoff (never retry non-idempotent writes
  without §10.3 dedupe/keys); circuit breaking for synchronous service-to-service
  calls (§10.6); bulkheads (separate pools/threads for relay vs request paths);
  load shedding at the gateway (§13.3) before saturation.
- **Security:** TLS everywhere (gateway terminates external; internal mTLS via
  mesh or cert-manager if required); least-privilege IAM per service (§13.7);
  NetworkPolicies default-deny (§13.2); image scanning + SBOM in CI (§13.8);
  dependency scanning (Dependabot/Renovate); audit logging of authZ denials;
  PII classification per service with encryption at rest (DB, buckets, broker).
- **Data protection:** backups tested by restore drills (§13.4); retention/GDPR
  deletion flows per service (event-sourced services: crypto-shredding or
  tombstone events, §10.5); DLQ payloads treated as sensitive data.

### 13.11 System checklist (multi-service projects)

- [ ] Topology (§13.1): services, DBs, broker namespaces, buckets — no shared mutable state across services.
- [ ] K8s (§13.2): Deployment/Service/HPA/probes/resources/PDB/NetworkPolicy per service; managed or operator-run stateful infra; graceful shutdown.
- [ ] Gateway (§13.3): TLS, routing, rate limits, edge CORS, `CorrelationId` injection.
- [ ] Data ops (§13.4): PITR backups, PgBouncer, migration jobs (expand/contract), broker DLQ/replay, S3 presigned-URL pattern + lifecycle.
- [ ] Secrets (§13.5): external secret store → K8s Secrets; nothing sensitive in git/images; rotation windows defined.
- [ ] Observability (§13.6): OTel traces/metrics/logs end-to-end, dashboards, SLO alerts with runbooks.
- [ ] IaC (§13.7): Terraform/Pulumi per environment, remote locked state, PR-reviewed plans, local kind/k3d parity.
- [ ] CI/CD (§13.8): build/test/scan/push immutable tags, GitOps or pipeline deploy, migration job, canary/rollback rehearsed.
- [ ] Local dev (§13.9): root compose runs the full system; Testcontainers in CI mirror it.
- [ ] Resilience/security (§13.10): timeouts/retries/circuit breakers, default-deny policies, least-privilege IAM, restore drills.
- [ ] Load testing: k6 smoke/load scripts with SLO thresholds (`references/loadtest/k6-smoke.js`), run nightly in CI.
- [ ] Drills & cost: restore/DLQ-replay/chaos drills rehearsed quarterly, per-service cost tags + budget alerts, multi-region decision documented (`references/drills/runbooks.md`).
