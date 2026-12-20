---
name: java-spring-layered-cqrs-architecture
description: Generic Java/Spring Boot architecture blueprint — layered/ports-and-adapters, robust DDD (rich aggregates, value objects, invariants, domain services), CQRS with Spring Modulith/application events + Mediation via command handlers, Spring Data JPA/PostgreSQL, Spring Security JWT, Testcontainers, and the Application/Configuration host split. Use when scaffolding a new Spring Boot API, adding a feature slice (Command/Query/Handler/Validator/Mapper/Response), wiring @SpringBootApplication/Configuration composition, reviewing layer boundaries, or deciding whether to adopt event-sourcing, outbox, saga/process-manager, or microservices.
metadata:
  namespace: java-spring
  topic: layered-cqrs-architecture
---

# Java Spring Boot Layered CQRS Architecture Blueprint

> Generic, project-agnostic blueprint for Spring Boot APIs (Spring Web MVC,
> Java 21+, PostgreSQL). Sibling of `dotnet-layered-cqrs-architecture` — same
> architecture, Spring idioms. Replace `{project}` with the target artifact name
> everywhere (e.g. `{project}-api`, `{project}-application`, `{project}-domain`,
> `{project}-persistence`). Build with Maven (multi-module) or Gradle (multi-project);
> examples use Maven.
> A copy-paste prompt distilled from this skill lives at
> `~/.copilot/prompts/java-spring-layered-cqrs-architecture.prompt.md` (user-level) —
> keep the two in sync; this file wins on conflict.
>
> **Companion files** (same folder as this SKILL.md): `references/` holds copy-ready
> manifests — `helm-chart/` (§13.2), `k8s/base/` Gateway API + cert-manager (§13.3),
> `terraform/modules/` network/postgres/broker/s3 (§13.7), `otel/` collector +
> Micrometer tracing (§13.6), `github-actions/ci-cd.yml` (§13.8), `loadtest/k6-smoke.js`
> and `drills/runbooks.md` (§13.11). `reference-impl/src/` is a runnable minimal
> service (build + tests green, incl. Testcontainers). Prefer copying from
> `references/`/`reference-impl/` over writing manifests from scratch.

## 0. Pattern inventory — what this blueprint includes

| Pattern | Included? | Notes |
|---|---|---|
| Layered Architecture (API → Application → Domain ← Persistence) | ✅ Yes | Maven modules mirroring §2; see dependency graph |
| Ports & Adapters (hexagonal, pragmatic) | ✅ Partial | Domain defines ports (`*Repository` interfaces, `UnitOfWork`/`TransactionTemplate` boundary, `CurrentUserPort`); Persistence/Application are adapters. Inbound ports are application services/commands, not controllers. |
| DDD | ✅ Yes (robust) | Rich aggregates with private setters/factory methods and enforced invariants; value objects (`Slug`, `Email`, `Money`); domain services for cross-aggregate rules; ubiquitous language. Full model in §3.1. |
| CQRS | ✅ Yes (single-model) | Command/query separation with dedicated handlers (Spring Modulith `ApplicationModule` + application events, or a lightweight mediator you own). Same JPA model for read/write by default; read-model split with event sourcing (§10.5). |
| Repository + Unit of Work | ✅ Yes | Spring Data JPA repositories per aggregate root; transaction boundary via `@Transactional` application services (the Spring Unit-of-Work idiom) — one transaction per use case. |
| Event Sourcing | ✅ Yes (available) | Event store as source of truth, aggregate rehydration, projections, snapshots, upcasters. Full implementation in §10.5. |
| Transactional Outbox | ✅ Yes (available) | Outbox table written in the aggregate transaction + relay publisher + broker (RabbitMQ/Kafka via Spring AMQP/Kafka or Spring Modulith event publication registry). Full implementation in §10.2. |
| Saga / Process Manager | ✅ Yes (available) | Orchestrated process managers and choreography with persisted saga state, compensations, timeouts. Full implementation in §10.4. |
| Microservices | ✅ Yes (available) | Service-per-bounded-context deployment of this same layering: database per service, integration via outbox/events, JWT-only auth coupling. Full implementation in §10.6. |
| Event-Driven Architecture | ✅ Yes (available) | Domain events in-process via Spring `ApplicationEventPublisher` (§10.1) plus integration events over a broker with idempotent consumers (§10.3). |
| Testcontainers | ✅ Yes | Shared PostgreSQL container + `@Testcontainers`/`@Container`, database reset per test; see §8. |
| Vertical-slice-ish feature folders | ✅ Yes | `commands/queries/handlers/validators/mappers/responses` grouped by aggregate inside Application (Spring Modulith modules align naturally). |
| Kubernetes deployment | ✅ Yes (available) | Per-service Deployment/Service/Ingress(or Gateway API), HPA, probes wired to Actuator health endpoints, ConfigMaps/Secrets, Helm or Kustomize. §13.2 + `references/helm-chart/`. |
| Object storage (S3-compatible) | ✅ Yes (available) | Blob/file storage via a Domain port + S3 adapter (AWS SDK v2); presigned URLs, bucket-per-service. §13.4. |
| API gateway / ingress | ✅ Yes (available) | Single entry point: routing, TLS termination, rate limiting. §13.3. |
| Observability | ✅ Yes (available) | Micrometer + OpenTelemetry tracing, Prometheus metrics, structured logs, SLO alerts. §13.6 + `references/otel/`. |
| Infrastructure as Code | ✅ Yes (available) | Terraform/Pulumi modules for cluster, DBs, broker, buckets, DNS. §13.7. |
| CI/CD delivery | ✅ Yes | Build/test → image → scan → deploy with rollback. §13.8 + `references/github-actions/`. |

**Rule for agents:** event-sourcing, outbox, saga/process-manager, EDA, and
microservices are first-class options of this blueprint (§10) — present them to
the developer as choices with their trade-offs, and implement the ones the
developer selects (in the §10.7 adoption order). Never silently impose or
silently omit them: state which options are in play for the task at hand.

## 1. Principles

1. **Dependencies point inward.** Domain knows nothing (no Spring, no JPA annotations on aggregates — mapping lives in Persistence); Application knows Domain; Persistence knows Domain; API knows Application + Persistence (composition root only).
2. **One use case = one vertical slice.** Command/Query → Handler (application service) → Validator → Mapper → Response, grouped by aggregate (Spring Modulith module per aggregate is ideal). Controllers stay thin: authorize, delegate to application service, map `Result`/exception → HTTP.
3. **Handlers orchestrate, aggregates decide, repositories persist.** Business rules and invariants live on aggregates/entities and value objects (§3.1); application services load an aggregate, invoke its behavior, and commit via the transaction boundary — they never reach into setters or re-implement domain rules. No JPA/HTTP/JWT types leak into Domain/Application contracts (except the current-user port exposing authentication details — known pragmatic leak, see §9).
4. **Fail with typed results/exceptions, validate at the edge, translate once.** Expected failures are typed domain/application exceptions or a `Result<T>` type you own; Bean Validation (`@Valid`) + custom validators guard input; one `@RestControllerAdvice` translates everything to RFC 7807 ProblemDetail.
5. **Explicit transaction boundary.** Application services are `@Transactional` (read-only for queries); repositories participate in that transaction. Reads use read-only transactions/projections and never commit writes.
6. **Real infrastructure in tests.** Integration tests run against real PostgreSQL (and broker) Testcontainers, not H2/InMemory substitutes.
7. **Each layer owns its Spring configuration.** The `@SpringBootApplication` class only scans and delegates; `@Configuration` classes live in their owning module (§4).

## 2. Solution & folder structure

```
{project}/                                # Maven multi-module root (pom.xml aggregator)
├── pom.xml                               # parent: Spring Boot version, dependencyManagement, modules
├── docker-compose.yml                    # system-level local dev (§13.9)
├── infra/                                # 🛠️ Platform (§13) — not referenced by any module
│   ├── terraform/                        #   cluster, DBs, broker, buckets, DNS, IAM (§13.7)
│   ├── k8s/                              #   base manifests or Helm chart per service (§13.2)
│   └── environments/                     #   dev/staging/prod values (no secrets — §13.5)
├── {project}-domain/                     # 💎 Core — ZERO Spring/JPA dependencies
│   └── src/main/java/.../domain/
│       ├── aggregate/                    #   AggregateRoot, Post aggregate (§3.1)
│       ├── valueobject/                  #   Slug, Email, Money — validated, immutable (§3.1)
│       ├── service/                      #   domain services: rules spanning aggregates (§3.1)
│       ├── event/                        #   domain events raised by aggregates (§10.1)
│       ├── enums/                        #   e.g. PostStatus { DRAFT, PUBLISHED }
│       └── port/                         #   Ports: PostRepository, CurrentUserPort, ...
├── {project}-application/                # 🧠 Use cases (CQRS) — depends ONLY on domain (+ Spring context for DI/events)
│   └── src/main/java/.../application/
│       ├── post/                         #   one package per aggregate (Modulith module)
│       │   ├── command/                  #   CreatePostCommand, PublishPostCommand (records)
│       │   ├── query/                    #   GetAllPostsQuery, GetFeedQuery
│       │   ├── handler/                  #   application services (one per use case)
│       │   ├── validator/                #   Bean Validation constraints + custom validators
│       │   ├── mapper/                   #   MapStruct mappers (Aggregate→Response)
│       │   └── response/                 #   DTO records (never return aggregates)
│       ├── config/                       #   @Configuration: Modulith, events, security wiring
│       └── shared/                       #   errors, advice helpers, SlugHelper-equivalents
├── {project}-persistence/                # 🔌 Adapter: Spring Data JPA outbound — depends ONLY on domain
│   └── src/main/java/.../persistence/
│       ├── jpa/                          #   Spring Data repositories + adapters implementing domain ports
│       ├── mapping/                      #   JPA AttributeConverters for value objects (§3.1)
│       └── config/                       #   @Configuration: DataSource, JPA, transactions
├── {project}-api/                        # 🚪 Adapter: Spring Web inbound + composition root
│   └── src/main/java/.../api/
│       ├── {Project}Application.java     #   @SpringBootApplication ONLY (see §4.1)
│       ├── config/                       #   @Configuration: Web, Security (JWT), Actuator, OpenAPI (§4.2)
│       └── controller/                   #   BaseController advice + one controller per aggregate (thin)
│   └── src/main/resources/
│       ├── application.yml               #   profile config (datasource via env, §13.5)
│       └── db/migration/                 #   Flyway migrations (preferred over Hibernate auto-DDL in prod)
└── {project}-tests/                      # 🧪 JUnit 5 + Mockito + AssertJ + Testcontainers
    └── src/test/java/.../
        ├── unit/                         #   domain/, handler/, validator/, controller/
        └── integration/                  #   @SpringBootTest + Testcontainers PostgreSQL (+ broker)
```

### Dependency graph (enforced by Maven module dependencies — verify before adding any)

```mermaid
flowchart TD
    API["{project}-api<br/>Web adapter + composition root"]
    APP["{project}-application<br/>CQRS use cases"]
    DOM["{project}-domain<br/>aggregates + ports (no deps)"]
    PER["{project}-persistence<br/>Spring Data JPA adapter"]
    TST["{project}-tests"]
    API --> APP
    API --> PER
    APP --> DOM
    PER --> DOM
    TST --> API
    TST --> APP
    TST --> DOM
    TST --> PER
```

Forbidden: Domain → anything (no `spring-*`, no `jakarta.persistence` on aggregates); Application → Persistence/API/JPA entities; Persistence → Application/API; controllers → repositories/JPA (application services only).

## 3. Layer responsibilities

### Domain (`{project}-domain`) — the core (robust DDD, §3.1)
- `AggregateRoot`: `UUID id` (private setter), audit `createdAt`/`updatedAt?`/`deletedAt?`, collected domain events (§10.1). Identity assigned by factory methods, never by setters/initializers.
- **Aggregates** (`aggregate/`): one root per consistency boundary, private setters, behavior methods enforcing invariants and raising domain events. Child entities/value objects reachable only through the root. JPA annotations do NOT live here — Persistence maps via converters/projections or separate JPA entities adapted to domain ports (see §3.1 EF→JPA consequences).
- **Value objects** (`valueobject/`): immutable records/classes validated at construction, equality by value — e.g. `Slug`, `Email`, `Money`, `DateRange`. Primitive obsession is a defect.
- **Domain services** (`service/`): stateless rules spanning aggregates. Pure domain logic — no I/O, no repositories, no Spring.
- Ports: `PostRepository` (domain interface; Spring Data implementation in Persistence), `CurrentUserPort`, `IFileStorage` (§13.4), `IEventStore` (§10.5), `IOutboxWriter` (§10.2). One repository port per aggregate root.
- Full modeling rules and sketches: §3.1.

#### 3.1 Robust DDD modeling (Domain)

The Domain is a rich model, not a data bag. Every rule below is mandatory for new code; handlers and validators complement the model, they never replace it.

**Building blocks**

| Block | Where | Rules |
|---|---|---|
| Aggregate root | `domain/aggregate/` | One per consistency boundary; only entry point for changes; private setters; behavior methods enforce invariants + raise events; repositories load/save roots only |
| Entity (child) | inside its aggregate | Identity by `UUID`; no public setters; mutated only via root methods; never referenced from another aggregate (use ids) |
| Value object | `domain/valueobject/` | Immutable (record or final class); validated in factory/`of(...)`; equality by value; no identity; replace-don't-mutate |
| Domain service | `domain/service/` | Stateless; logic spanning aggregates; pure (no I/O/repos/clock unless injected as domain concept) |
| Domain event | `domain/event/` | Past-tense fact raised by aggregates (§10.1); carries ids + facts, never behavior |
| Specification (optional) | `domain/service/` or `domain/specification/` | Encapsulated predicates reused by repos/handlers (Spring Data `Specification` lives in Persistence; domain specs are pure predicates) |

**Aggregate design rules**
1. **One aggregate per transaction.** An application service loads one root, calls behavior, commits (`@Transactional`). Cross-aggregate consistency is eventual (§10.3/§10.4), never multi-root.
2. **Invariants live on the aggregate.** Behavior methods validate preconditions and throw `DomainException` on violation — invalid state must be unrepresentable through the public API.
3. **No public setters.** Construction only via factory methods (`Post.create(...)`, `Post.rehydrate(...)` for §10.5) or Persistence materialization (protected no-arg ctor + field access via JPA in Persistence-owned entities/adapters).
4. **References by id across aggregates.** `authorId` is a `UUID` (owner from JWT, no FK/navigation to a User entity); collections inside one aggregate are owned by the root.
5. **Behavior raises events.** State-changing methods register domain events (§10.1); application services publish after commit (Spring Modulith `@ApplicationModuleListener` / `ApplicationEventPublisher`) — aggregates never publish directly.
6. **Ubiquitous language.** Names, methods (`publish()`, `rename()`, `assignTag()`), and error messages use business vocabulary — same words in API contracts, tests, and docs.

**Value object sketch**

```java
// domain/valueobject/Slug.java
public record Slug(String value) {
    public Slug {
        if (value == null || value.length() < 3 || value.length() > 255
                || !value.equals(slugify(value))) {
            throw new DomainException("Invalid slug: " + value);
        }
    }
    public static Slug of(String raw) { return new Slug(slugify(raw)); }
    private static String slugify(String raw) { /* lowercase, hyphenate, strip */ }
}
```

**Rich aggregate sketch**

```java
// domain/aggregate/Post.java
public final class Post extends AggregateRoot {
    private String title;
    private Slug slug;
    private String summary;
    private String body;
    private PostStatus status;
    private UUID authorId;

    private Post() {} // Persistence materialization only

    public static Post create(String title, Slug slug, String summary, String body, UUID authorId) {
        guardTitle(title);
        var post = new Post();
        post.id = UUID.randomUUID();
        post.title = title; post.slug = slug; post.summary = summary;
        post.body = body; post.authorId = authorId; post.status = PostStatus.DRAFT;
        post.registerEvent(new PostCreated(post.id, post.authorId));
        return post;
    }

    public void publish(Instant when) {
        if (status == PostStatus.PUBLISHED) throw new DomainException("Post is already published.");
        if (body == null || body.isBlank()) throw new DomainException("Cannot publish a post without a body.");
        this.status = PostStatus.PUBLISHED;
        registerEvent(new PostPublished(id, authorId, when));
    }
    // rename(...), etc. — each guards invariants, then mutates. Private setters only.
}
```

**Domain services** — rules no single aggregate owns (tag resolution, slug-uniqueness policy). Pure and synchronous; application services supply loaded aggregates/ids and persist results.

**Where rules live (defense in depth)**

| Rule kind | Home | Example |
|---|---|---|
| Invariants that must ALWAYS hold | Aggregate / value object (throws `DomainException`) | Slug format, cannot publish empty body |
| Cross-aggregate rules | Domain service | Tag resolution/dedup |
| Input shape | Bean Validation (`@Valid` + constraints) + custom validators | Required fields, max lengths — fast feedback at edge |
| Authorization / visibility | Security annotations + query handlers | Roles at edge; Admin=all / User=own / Anonymous=published in handlers |
| Persistence constraints | JPA mapping + DB checks + Flyway | Column types/lengths, unique indexes, FKs |

Validators mirror aggregate invariants for early errors — the aggregate remains final authority.

**JPA consequences (Persistence layer)**
- Domain stays annotation-free: either (a) JPA entities in Persistence adapted to domain ports, or (b) aggregates annotated in Persistence-owned subclasses — prefer (a) for strict purity, (b) only with `@Entity` on domain classes behind a team decision. Map value objects with `@Convert` (`AttributeConverter`) or `@Embeddable`.
- Flyway migrations own the schema in prod (Hibernate `ddl-auto: validate`); explicit column types/lengths in DDL, consistent with value-object validation.
- `DomainException` surfaces through `@RestControllerAdvice` as 400/409 ProblemDetail — never 500.

**Testing the model**
- Unit-test aggregates directly (no mocks): factory guards, behavior happy paths + violations, events raised. Value-object tests per rule.
- Handler tests mock ports and assert orchestration (load → behavior → commit), not domain rules.
- Mirror folders: `tests/unit/domain/`, `tests/unit/valueobject/`.

### Application (`{project}-application`) — use cases
- **Commands/queries** are immutable records (`CreatePostCommand`, `GetAllPostsQuery`). Naming: `Create{Aggregate}Command`, `GetAll{Aggregate}Query`, …
- **Handlers** are application services (`@Service`, package-private where Modulith allows), constructor-injected with ports only. Pattern: load aggregate (or factory-create) → invoke behavior → save via repository port → transaction commits → publish raised domain events (§10.1) → map aggregate→response (MapStruct). Queries: `@Transactional(readOnly = true)` → port query → map. Visibility rules live in query handlers.
- **Validators**: Bean Validation on command records (`@NotBlank`, `@Size`) + custom `Validator` beans for cross-field rules. Executed by Spring MVC `@Valid` before the handler runs.
- **Mappers**: MapStruct `@Mapper` interfaces (Aggregate→Response). Request values feed factories/behavior — aggregates are never mapped into existence.
- **Responses**: DTO records — never return aggregates/entities.
- **Shared**: typed errors (`EntityNotFoundException`, `EntityAlreadyExistsException` : `RuntimeException` or your `Result<T>`), `@RestControllerAdvice` → ProblemDetail, helpers (slug generation lives in the `Slug` value object, §3.1).
- **DI/config** (`config/`): `@Configuration` classes per concern (Modulith events, async listeners, security wiring delegated to API module). JWT resource-server config lives in API (§4.5) — Application depends only on the `CurrentUserPort`.

### Persistence (`{project}-persistence`) — Spring Data JPA adapter
- Spring Data JPA repositories implementing domain ports (adapters where domain ≠ JPA entity); `@Entity`/`@Table` mappings with explicit column definitions; `AttributeConverter`s for value objects.
- Flyway migrations in `db/migration/` (API module resources or Persistence — pick one owner per service); Hibernate `validate` in prod.
- **DI/config** (`config/`): `@Configuration` for `DataSource` (HikariCP), JPA properties, transaction manager. Connection via env (`PGHOST`/`PGPORT`/`PGDATABASE`/`PGUSER`/`PGPASSWORD` or `SPRING_DATASOURCE_*`) with `application.yml` fallback (§13.5).

### API (`{project}-api`) — Spring Web adapter + composition root
- Composition lives in the `@SpringBootApplication` class + `config/` — see §4. Controllers, security, and Actuator details in §4.4–§4.5.
- **Controllers** (one per aggregate): `@RestController`, `@RequestMapping("/api/v{version}/posts")`, `@PreAuthorize` per action (`@PermitAll` for public reads). Body: log → delegate to application service → return `ResponseEntity`. No business logic, no repository access.
- AuthN/Z: Spring Security OAuth2 Resource Server (JWT) against an external identity authority; roles (e.g. `ADMIN`/`USER`) enforced via `@PreAuthorize` + handler visibility rules. Secrets via env, never committed.

## 4. Host & composition root — the `@SpringBootApplication` / `@Configuration` split

The API module is the **composition root**: the only place that knows concrete
layers. It has one bootstrap class with a strictly limited job, plus per-module
`@Configuration` classes. Mixing concerns (business beans in the bootstrap class,
web config in Application) is the most common way this blueprint erodes.

```mermaid
flowchart LR
    APP["@SpringBootApplication<br/>HOW the process starts"] -->|"component scan"| CFG["@Configuration classes<br/>WHAT the app contains"]
    CFG -->|"per-module config"| MOD["domain / application / persistence / api configs"]
    APP -->|"SpringApplication.run"| CTX["ApplicationContext"]
```

### 4.1 `@SpringBootApplication` class — process bootstrap ONLY

Responsibility: *how the process starts*. It must stay tiny — no business beans, no pipeline ordering, no profiles logic beyond activation.

| Concern | Reference implementation |
|---|---|
| Entry point | `public static void main(String[] args) { SpringApplication.run({Project}Application.class, args); }` |
| Component scan | `@SpringBootApplication(scanBasePackages = "...")` scoped to the service's base package — never scan other services' packages |
| Modulith (optional) | `@ApplicationModule` on the class or per-module `package-info.java` when using Spring Modulith (§10.1 events, §10.4 sagas) |
| Failure handling | Let Spring Boot fail fast; log via `ApplicationRunner` only for the startup banner — fatal handling is the container's job (exit code ≠ 0) |
| Coverage | Exclude from coverage (`@ExcludeFromCodeCoverage`-equivalent: JaCoCo excludes) — exercised by integration tests |

Rules:
- The bootstrap class references **only** Spring Boot auto-configuration. If you need a repository, `EntityManager`, or broker template here, you are in the wrong file.
- Keep it `public` with a protected/no-arg implicit constructor (required by `@SpringBootTest`).
- Do not read business configuration here beyond `SpringApplication` builder tweaks (banner, headless mode).

### 4.2 `@Configuration` classes — registration ONLY (one per concern, in the owning module)

Responsibility: *what the app contains*. Each module registers its own beans:

1. **Persistence module** (`persistence/config/`): `DataSource` (Hikari), JPA/Hibernate properties, `PlatformTransactionManager`, Flyway bean. Never registered from API.
2. **Application module** (`application/config/`): Modulith event publication, async listener config (`@EnableAsync` where needed), domain-service beans. Never registers web/security beans.
3. **API module** (`api/config/`): Spring Security filter chain (JWT resource server), Actuator exposure, OpenAPI (springdoc), CORS, `@RestControllerAdvice`. Never registers repositories or JPA.

```java
// api/config/SecurityConfig.java (sketch — JWT resource server, §4.5)
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {
    @Bean SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        return http
            .csrf(csrf -> csrf.disable())
            .sessionManagement(s -> s.sessionCreationPolicy(STATELESS))
            .authorizeHttpRequests(a -> a
                .requestMatchers("/actuator/health/**", "/api/v1/posts/feed").permitAll()
                .anyRequest().authenticated())
            .oauth2ResourceServer(o -> o.jwt(jwt -> jwt.decoder(jwtDecoder())))
            .build();
    }
    @Bean JwtDecoder jwtDecoder() { /* issuer-uri + audience validation from config/env */ }
}
```

Rules:
- `@Configuration` classes must not contain business logic — only bean definitions and wiring.
- Environment branching (`@Profile`) belongs in config classes, not scattered through controllers/handlers.
- Anything reusable across hosts (tests, workers) must be reachable without the bootstrap class: module configs + `@SpringBootTest` (§8).

### 4.3 Profiles & externalized configuration

Spring profiles (`dev`, `staging`, `prod`) select `application-{profile}.yml`. Secrets never live in profile files (§13.5): datasource/broker/JWT keys come from env vars (`SPRING_DATASOURCE_URL`, `PGPASSWORD`, `ISSUER_SIGNING_KEY`) or the secret store. The same image runs in every environment; only profile + env differ.

### 4.4 Controllers (inbound adapter)

- One controller per aggregate + one `@RestControllerAdvice` for ProblemDetail mapping (§7).
- Route/version/authorize annotations per action; OpenAPI annotations document 200/400/401/403/404/500.
- Every handler method delegates to an application service; `CancellationToken` has no Spring equivalent — rely on container request timeouts and interrupt-aware blocking calls.
- Returning aggregates/entities directly is forbidden — responses are DTO records (§3).

### 4.5 Layer configuration summary (the actual registration code)

| Config | Module | Registers |
|---|---|---|
| `PersistenceConfig` | Persistence | DataSource (Hikari), JPA, transactions, Flyway |
| `ApplicationConfig` | Application | Modulith events, async listeners, domain-service beans, `CurrentUserPort` adapter |
| `SecurityConfig` + `WebConfig` + `ActuatorConfig` | API | JWT filter chain, CORS, Actuator health/info, springdoc OpenAPI, `@RestControllerAdvice` |

## 5. Request lifecycle (trace one call end-to-end)

```mermaid
sequenceDiagram
    participant C as Controller (API)
    participant S as Security + @Valid
    participant H as Application service (handler)
    participant R as Repository port (Persistence)
    participant DB as PostgreSQL
    C->>S: POST /api/v1/posts (JWT + @Valid command)
    S->>S: Bean Validation (invalid → 400 ProblemDetail, handler never runs)
    S->>H: createPost(command) @Transactional
    H->>H: factory-create aggregate (invariants enforced, §3.1)
    H->>R: save(aggregate)
    H->>DB: commit (single transaction)
    H->>H: publish raised domain events (§10.1)
    H-->>C: Response DTO
    C-->>C: 200 / 404 / 400 via advice
```

Query path is identical minus writes: `@Transactional(readOnly=true)` → port query → map → `200`.

## 6. Recipe: add a new use case (copy this checklist)

For aggregate `X` and operation `DoX` (e.g. `PublishPost`):

1. **Domain** (only if new state/query needed): behavior/invariant on aggregate `X` or a value object (§3.1), method on `XRepository` port (port first), enum under `domain/enums/` if needed. Never add Spring/JPA/HTTP types here.
2. **Command/Query**: immutable record `DoXCommand(...)` / `DoXQuery(...)` in `application/x/command|query/`.
3. **Response**: DTO record `DoXResponse` in `application/x/response/` (never return the aggregate).
4. **Validator**: Bean Validation constraints on the command record + custom validator bean if cross-field (skip only for parameterless queries).
5. **Mapper**: MapStruct `@Mapper` in `application/x/mapper/` (Aggregate→Response). Aggregates are built via factories/behavior (§3.1), never mapped into existence.
6. **Handler**: application service in `application/x/handler/`; inject ports only; `@Transactional` (read-only for queries); load-or-create aggregate → invoke behavior → save → publish domain events after commit (§10.1).
7. **Controller action**: thin method in `XController` — `@PostMapping` etc., `@PreAuthorize`/`@PermitAll`, OpenAPI annotations, delegate → `ResponseEntity`. No logic.
8. **Persistence**: implement new port method in `persistence/jpa/` (projections/`@Query` for reads, converters for value objects); Flyway migration if schema changed.
9. **DI**: register new beans in the owning module's `@Configuration` (§4.5); component scan picks up `@Service`/`@Repository` automatically. Never register beans in the bootstrap class.
10. **Tests**: unit test aggregate (no mocks) + handler (Mockito ports, AssertJ, verify save/commit semantics) + validator tests; integration test via `@SpringBootTest` + Testcontainers if HTTP/DB behavior matters. Mirror `tests/unit/...` folders.

Worked example (generic): `CreatePost` = `application/post/command/CreatePostCommand.java` → `application/post/handler/CreatePostHandler.java` (factory-creates `Post` with `Slug.of(...)` + owner id from `CurrentUserPort`, resolves tags via domain service (§3.1), saves, publishes events) → Bean Validation on the command → MapStruct Aggregate→Response → `PostsController.create`.

## 7. Cross-cutting concerns

| Concern | Where | How |
|---|---|---|
| Validation | Bean Validation on commands + custom validators | `@Valid` in controllers; invalid input → 400 ProblemDetail before handler runs |
| Expected errors | Typed exceptions (`EntityNotFoundException`, …) or your `Result<T>` | Handlers throw/return typed failures; `@RestControllerAdvice` maps to 404/400 |
| Domain invariant violations | Aggregates/value objects throw `DomainException` (§3.1) | Advice maps to 400 (invalid transition) or 409 (conflict) ProblemDetail — never 500 |
| Unexpected errors | `@RestControllerAdvice` (`@ExceptionHandler(Exception.class)`) | ProblemDetail (RFC 7807); validation → 400 (403 if any constraint is Forbidden), `errors[]` extension |
| AuthN | `api/config/SecurityConfig` | OAuth2 Resource Server JWT, issuer/audience validation from config/env |
| AuthZ | Controllers + query handlers | `@PreAuthorize` at edge; data visibility (own vs published vs all) in handlers |
| Current user | `CurrentUserPort` adapter (Application) | `SecurityContextHolder` → `UUID` user id + roles; Domain port exposes ids/roles only |
| Logging | Logback/SLF4J (Boot default) or Log4j2 | Structured JSON in prod; log at controller edge + startup |
| API versioning/docs | Controllers + springdoc | URI versioning (`/api/v1/...`) + header support; springdoc-openapi; Actuator `/actuator/health` (+ readiness/liveness groups, §13.2) |
| Config/secrets | `application*.yml` + env | `SPRING_DATASOURCE_*`, `PG*`, `ISSUER_SIGNING_KEY` env override files; secret store in prod (§13.5) |
| Transactions | Application services `@Transactional` | One transaction per use case; read-only for queries; outbox/saga rows join it (§10) |

## 8. Testing strategy

- **Unit** (`tests/unit/`): JUnit 5 + Mockito + AssertJ. Domain tests need no mocks (aggregates/value objects directly). Handler tests mock ports, assert results and interactions (save called, events published). Validator tests assert specific violations. Controller tests use `@WebMvcTest` + `@MockBean` application services. No DB, no HTTP server.
- **Integration** (`tests/integration/`): `@SpringBootTest` + Testcontainers PostgreSQL (`@Container`/`@ServiceConnection`) and broker where messaging is involved; schema from Flyway migrations; database reset per test (truncate via JDBC/`@Sql` or Testcontainers reuse + cleanup). Test security via `@WithMockUser` or a test JWT filter. Opt into shared-container collections to avoid Docker network collisions (one container per suite, not per class).
- **CI**: `ci.yml` runs `mvn -B verify` (or Gradle `check`) on the modules (keep JDK/Spring Boot versions aligned with `pom.xml`); Docker image via auto-tag → GHCR `latest` + version tags (§13.8, `references/github-actions/ci-cd.yml`).

## 9. Known warts — do not copy blindly into new projects

1. **Legacy anemic entities in older code**: pre-existing JPA entities used as DTOs with public setters. New aggregates follow §3.1 (rich model); refactor legacy entities opportunistically when touched — do not add new anemic entities.
2. **Inconsistent not-found handling**: returning `null`/`Optional.empty` leaking to controllers vs typed exceptions. New code: typed exceptions (or `Result<T>`) mapped once in advice — never null bodies with 200.
3. **Response DTOs flatten types**: dates/enums as `String` loses type safety. Prefer `Instant`/enums in responses (Jackson handles serialization).
4. **Soft-delete stamp, hard delete**: `deletedAt` set then row removed. Pick one: real soft-delete (query filter) or hard delete.
5. **`CurrentUserPort` leaking `Authentication`/`Principal`** into Domain. Prefer `UUID userId` + `hasRole(...)` only.
6. **God `@SpringBootApplication` / config classes with business logic** — keep bootstrap tiny, configs wiring-only (§4).
7. **Hibernate auto-DDL in prod** (`ddl-auto: update`) — use Flyway + `validate`; auto-migrate on boot is unsafe scaled-out (§13.4).
8. **Permissive CORS** (`allowedOriginPatterns: *` with credentials) and JWT validation shortcuts in dev — tighten for production; secrets via env/secret store only.
9. **Duplicated related-aggregate resolution** across handlers — extract a domain service (§3.1) when adding a third caller.
10. **No pagination** on list endpoints (use Spring Data `Pageable` + `Page<T>` responses), **missing timeouts** on outbound calls — set them everywhere in new code.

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
- Delivery is **at-least-once** end-to-end. Every consumer/handler must be **idempotent** (dedupe by `eventId`/`messageId`); every publisher must tolerate duplicates.
- Events are **immutable contracts**: version them (`eventType` + `schemaVersion`), never rename/repurpose fields; add new fields as optional, bump version to change meaning.
- Correlation flows everywhere: `correlationId` (one business operation) + `causationId` (the event/command that caused this one) on every message.

### 10.1 Domain events (in-process) — the prerequisite for everything else

**Trigger:** side effects within the same service (audit, cache invalidation, read-model updates, notifications) that must run after a successful commit.

**Placement:** event types in Domain (`domain/event/`); dispatch in Application via Spring Modulith (`@ApplicationModuleListener`) or `ApplicationEventPublisher`; zero new infrastructure.

```java
// domain/event/PostPublished.java
public record PostPublished(UUID postId, UUID authorId, Instant datePublish,
                            UUID eventId, Instant occurredAt, UUID correlationId) {
    public PostPublished(UUID postId, UUID authorId, Instant datePublish) {
        this(postId, authorId, datePublish, UUID.randomUUID(), Instant.now(), UUID.randomUUID());
    }
}

// domain/aggregate/AggregateRoot.java — collects events until dispatched
public abstract class AggregateRoot {
    private final List<Object> domainEvents = new ArrayList<>();
    public List<Object> domainEvents() { return List.copyOf(domainEvents); }
    protected void registerEvent(Object event) { domainEvents.add(event); }
    public void clearDomainEvents() { domainEvents.clear(); }
}

// application/post/handler/PublishPostHandler.java (sketch)
@Transactional
public PublishPostResponse publish(PublishPostCommand cmd) {
    var post = postRepository.findById(cmd.id())
        .orElseThrow(() -> new EntityNotFoundException("Post " + cmd.id() + " not found."));
    post.publish(Instant.now()); // aggregate raises PostPublished internally
    postRepository.save(post);
    cmd.events().publishAll(post.domainEvents()); // after commit via Modulith transaction listener
    post.clearDomainEvents();
    return mapper.toResponse(post);
}
```

Rules:
- **Dispatch after commit, never before.** Modulith `@ApplicationModuleListener` (transaction-bound) or explicit publish after the `@Transactional` method returns. If dispatch must be atomic with the write, you need the outbox (§10.2) — in-process publish is best-effort.
- Listeners live in Application (`application/post/listener/`), are idempotent + fast (request thread or async executor). Slow/failable work belongs behind the outbox/broker (§10.2–§10.3).
- Aggregates raise events from behavior methods (`publish()`, `rename()`), not from setters — aggregates expose behavior only (§3.1).
- A failing listener must not fail the already-committed request: log + swallow (or record for retry), never roll back.

**Tests:** unit-test that the handler raises the expected event and listeners run after commit; integration-test the observable side effect (e.g. audit row written).

### 10.2 Transactional outbox + message broker

**Trigger:** other services/processes must reliably react to changes (integration events), where "DB committed but message lost" is unacceptable.

**Packages:** Spring Modulith event publication registry (JPA-backed outbox, recommended) *or* Spring AMQP / Spring Kafka with a hand-rolled relay. Testcontainers modules: `testcontainers:rabbitmq`, `testcontainers:kafka` (still keep one real-broker integration test).

**Schema** (Flyway migration in Persistence; table owned by the writing service):

```sql
CREATE TABLE outbox_messages (
    id              uuid PRIMARY KEY,          -- == eventId, dedupe key downstream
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
{project}-domain/port/                       OutboxWriter port (Application depends on this, never on JPA)
{project}-contracts/.../event/               integration-event contracts (§10.3) — payload types
{project}-persistence/jpa/                   OutboxMessage JPA entity + Spring Data repository
{project}-persistence/relay/                 OutboxRelay (scheduled publisher loop)
{project}-api/config/                        @EnableScheduling + relay bean registration (§4: wiring only)
```

```java
// domain/port/OutboxWriter.java — port (Application depends on this, never on JPA)
public interface OutboxWriter {
    <T extends IntegrationEvent> void enqueue(T event, UUID aggregateId);
}

// persistence/jpa/OutboxRepositoryAdapter.java — writes in the SAME transaction
@Service
public class OutboxRepositoryAdapter implements OutboxWriter {
    public <T extends IntegrationEvent> void enqueue(T event, UUID aggregateId) {
        outboxRepository.save(OutboxMessage.from(event, aggregateId)); // same EntityManager/tx
    }
}

// application handler — enqueue BEFORE commit so both rows land atomically:
postRepository.save(post);
outboxWriter.enqueue(new PostPublishedIntegrationEvent(...), post.getId());
return mapper.toResponse(post); // @Transactional commits aggregate + outbox together

// persistence/relay/OutboxRelay.java — @Scheduled publisher, own transaction per batch
@Scheduled(fixedDelayString = "${outbox.poll-ms:1000}")
public void publishPending() {
    for (var msg : outboxRepository.findPendingForUpdate(batchSize)) {
        try { publisher.publish(msg); outboxRepository.markProcessed(msg.id()); }
        catch (Exception ex) { outboxRepository.recordFailure(msg.id(), ex.getMessage()); }
    }
}
```

Rules:
- The relay runs **outside** request transactions (`@Scheduled` + `@Transactional` per batch), polling with `FOR UPDATE SKIP LOCKED` (safe with multiple instances) or Modulith's publication registry. Publish-then-mark-processed gives at-least-once: a crash between the two re-publishes — consumers dedupe (§10.3). Never mark before publish.
- Cap `attempts`; after N failures move to a dead-letter state and alert — do not retry forever.
- Payload is the **integration-event contract** (§10.3), not the domain event and not the entity. Serialize explicitly (Jackson); never serialize JPA entities.
- Register scheduling in the API module config (§4.5); the relay itself lives in Persistence and depends only on Domain ports + broker client.

**Tests:** Testcontainers with real PostgreSQL + real broker: handler commits → relay publishes → consumer receives exactly-once-effect (dedupe). Failure test: kill publisher mid-batch, assert re-delivery + dedupe. Unit-test `enqueue` mapping.

### 10.3 Integration events & consumers (event-driven architecture)

**Trigger:** services react to each other's facts asynchronously (the EDA half of §10.2).

**Contract rules** (events live in a shared contracts module — `{project}-contracts` referenced by publishers/consumers, or duplicated per service with schema tests; never reference another service's Domain/Application):

```java
// contracts/event/PostPublishedIntegrationEvent.java
public record PostPublishedIntegrationEvent(
        UUID eventId, UUID correlationId, UUID causationId,
        Instant occurredAt, int schemaVersion,
        UUID postId, UUID authorId, Instant datePublish) implements IntegrationEvent {}
```

- Past-tense names (`PostPublished`, `TagCreated`), immutable, versioned (`schemaVersion` int; additive optional fields only within a version).
- Carry ids + facts consumers need; never carry behavior, never leak internal entity shapes. Consumers must tolerate unknown fields and missing optional ones (Jackson `@JsonIgnoreProperties(ignoreUnknown = true)`).

**Consumer sketch** (Spring AMQP shown; Kafka = same shape with `@KafkaListener`):

```java
// application/post/consumer/PostPublishedConsumer.java
@Service
public class PostPublishedConsumer {
    @RabbitListener(queues = "post.published")
    @Transactional
    public void on(PostPublishedIntegrationEvent event) {
        if (processedStore.alreadyProcessed(event.eventId())) return; // dedupe
        // ... apply effect in ONE transaction with the dedupe marker:
        processedStore.markProcessed(event.eventId());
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
- Consumer effect + dedupe marker commit in **one transaction** — that is what makes at-least-once delivery effectively-once.
- Consumers are idempotent even beyond dedupe (upserts, natural-key checks): redelivery after dedupe-row loss must still be safe.
- Ordering: assume **no global order**; design effects to be order-tolerant or sequence per aggregate (`aggregateId` + monotonic `sequence`/version check).
- Poison messages: bounded retries with backoff → DLQ + alert; never infinite redelivery. Log `eventId`/`correlationId` on every consume.
- In-process events (§10.1) stay for same-service reactions; integration events (§10.3) are only for cross-service facts. Do not publish domain events directly to the broker.

**Tests:** consumer unit tests (duplicate delivery = no-op; out-of-order safe); Testcontainers broker integration test (publish → consume → assert effect once); contract tests pinning serialized payload shape per `schemaVersion`.

### 10.4 Saga / process manager

**Trigger:** a business workflow spans aggregates/services with multiple steps, waiting states, timeouts, or compensations (e.g. publish → notify → index → archive). Two styles — pick per workflow:

| Style | Owner | Use when |
|---|---|---|
| **Orchestration (process manager)** | One service owns saga state, sends commands, reacts to replies/events, enforces timeouts | Workflow needs a clear owner, visibility, and compensation sequencing |
| **Choreography** | Each service reacts to events (§10.3), no central state | Simple linear flows, few participants, no compensation complexity |

**Orchestrated process-manager sketch** (hand-rolled state machine over your broker + a saga table; Spring Modulith has no built-in saga — own the state machine):

```
{project}-application/post/saga/PublishPostSaga.java        process manager (state machine)
{project}-application/post/saga/PublishPostSagaData.java    persisted state (JPA entity in Persistence)
{project}-persistence/jpa/PublishPostSagaRepository.java
```

```java
// application/post/saga/PublishPostSagaData.java (JPA entity lives in Persistence; shown here for shape)
public class PublishPostSagaData {
    @Id private UUID correlationId;          // == postId (natural correlation)
    private String currentState;
    private UUID postId;
    private int retryCount;
    private Instant deadline;                // timeout enforcement
    @Version private long version;           // optimistic concurrency
}

// application/post/saga/PublishPostSaga.java (sketch)
@Service
public class PublishPostSaga {
    @Transactional
    public void on(PublishPostRequested event) {
        var saga = sagaRepository.findById(event.postId()).orElseGet(() -> PublishPostSagaData.start(event.postId()));
        switch (saga.currentState()) {
            case "STARTED" -> { saga.awaitingIndexing(); commandBus.send(new IndexPostCommand(saga.postId())); }
            default -> { /* duplicate/out-of-order: no-op (idempotent) */ }
        }
        sagaRepository.save(saga);
    }
    @Transactional
    public void on(PostIndexed event) { /* AWAITING_INDEXING -> COMPLETED, finalize */ }
    @Transactional
    public void on(IndexingFailed event) { /* retry < 3 ? resend : faulted + compensate */ }
    @Scheduled(fixedDelay = 60_000)
    public void enforceTimeouts() { /* deadline passed -> Faulted + compensate */ }
}
```

Rules:
- **Saga state is persisted** in the owning service's DB, updated in the same transaction as any outbox command it emits. Saga handlers are idempotent (duplicate events = no-op transitions) and concurrency-safe (`@Version` optimistic locking; retry on conflict).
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
{project}-domain/event/                      domain events (now the persisted truth)
{project}-domain/port/EventStore.java        port: append / load / readAll
{project}-persistence/eventstore/            JPA/JDBC IEventStore adapter + EventRecord mapping
{project}-application/projection/            read-model builders (event → query tables)
{project}-application/post/handler/          load aggregate → apply → append (expected version)
```

```java
// domain/port/EventStore.java
public interface EventStore {
    void append(String streamId, String streamType, long expectedVersion, List<Object> events);
    List<Object> load(String streamId);
    List<Object> readAll(long fromVersion); // projections/replay
}

// domain/aggregate/Post.java — event-sourced aggregate (sketch)
public final class Post extends AggregateRoot {
    private String title = "";
    private PostStatus status;
    private long version; // last applied stream version

    public void publish(Instant when) { apply(new PostPublished(id, authorId, when)); }
    private void apply(PostPublished e) { this.status = PostStatus.PUBLISHED; this.version++; registerEvent(e); }
    private void when(Object event) { if (event instanceof PostPublished p) apply(p); /* ... */ } // private: only rehydrate replays
    public static Post rehydrate(List<Object> history) {
        var post = new Post();
        history.forEach(post::when);
        post.clearDomainEvents();
        return post;
    }
}

// application handler — optimistic concurrency via expectedVersion:
var post = Post.rehydrate(eventStore.load(id.toString()));
post.publish(Instant.now());
eventStore.append(id.toString(), "Post", post.version() - post.domainEvents().size(),
                  post.domainEvents()); // throws on concurrent write → map to 409
```

Rules:
- **Append is atomic + concurrency-checked**: `(stream_id, version)` PK + expected-version check; conflicts surface as 409 Conflict, never silent overwrite.
- **Upcasting, not rewriting**: old payloads stay; readers upcast `schema_version N → N+1` on load. Never edit stored events.
- **Snapshots** when streams grow long: persist aggregate state at version V, replay only `> V`. Snapshot table is a cache — events remain truth.
- **Projections are disposable**: query handlers read projection tables (§3 repositories now read projections, not aggregates); rebuild = replay `readAll(0)` into fresh tables. Projection handlers are §10.3-style idempotent consumers of the store's own events (checkpoint per projection).
- Publishing integration events from an event-sourced aggregate still goes through the outbox (§10.2): append events + outbox row in one transaction (same datasource), relay publishes after.
- Migration path from §3 state: dual-write period (save state + append events), backfill events from current rows, cut reads to projections, then drop state tables.

**Tests:** aggregate replay tests (given history → expected state); concurrency test (two writers, one wins, other gets conflict); projection rebuild test (delete projection tables → replay → identical query results); upcaster tests per version.

### 10.6 Microservices

**Trigger:** independent deploy/scale/team ownership per bounded context — not "the monolith feels big". Splitting is an organizational decision with a distributed-systems price; the layering (§2–§4) is reused unchanged per service.

**Split rules:**
- **Seam = bounded context / aggregate cluster**, never technical layers. Natural seams: content (`Post`/`Tag`) vs Identity (already external via JWT); `Post` and `Tag` usually stay together (same context).
- **Database per service**: no shared DB, no cross-service joins/FKs. Cross-service reads go through APIs or locally-replicated projections fed by §10.3 events.
- **Integration only via §10.2/§10.3** (outbox + integration events) for facts, synchronous APIs only for queries that need immediate answers (with timeouts, circuit breaking via Resilience4j, and a fallback). Never distributed transactions (no 2PC/XA).
- **Each service is a full §2 solution**: own domain/application/persistence/api/tests modules, own Flyway migrations, own CI/CD, own Actuator health/readiness (§4.2). Shared code limited to a small `contracts` module (§10.3) — never share Domain/Application.
- **Auth stays token-based**: services validate JWTs from the same external identity authority (§3); no service calls another to "check the token". Propagate `correlationId` in headers/messages across every hop.
- **Strangler migration**: extract one context at a time behind the gateway/API facade; dual-publish events during cutover; keep the monolith's handlers as consumers of the extracted service's events until reads/writes fully move.

**Per-service target shape** (identical to §2, plus messaging):

```
{service}-domain/          aggregates, domain events (§10.1), ports
{service}-application/     CQRS handlers, projections (§10.5), sagas (§10.4), consumers (§10.3)
{service}-persistence/     JPA adapter, outbox (§10.2), event store (§10.5), saga store (§10.4)
{service}-api/             @SpringBootApplication (§4) + scheduling/relay + consumers
{service}-contracts/       integration-event contracts only (§10.3)
{service}-tests/           unit + Testcontainers (Postgres + broker) (§8)
```

**Infrastructure:** see §13 (System & Infrastructure Blueprint) — K8s manifests (`references/helm-chart/`), gateway/ingress, S3-compatible storage, broker operations, observability, IaC, and CI/CD for the multi-service system. docker-compose per service for local dev; compose the full system only at the repo/system level (§13.9).

**Tests:** per-service suites as in §8/§10.1–§10.5, plus consumer-driven contract tests between publisher and consumer services (payload shape per `schemaVersion`).

### 10.7 Combined target shape & adoption checklist

```
Service/
  domain/         aggregates + behavior, domain events (§10.1), ports (EventStore §10.5)
  application/    commands/queries + handlers, projections (§10.5), process managers (§10.4),
                  event consumers (§10.3), OutboxWriter port (§10.2)
  persistence/    JPA adapter, outbox + relay (§10.2), event store (§10.5), saga store (§10.4),
                  processed-messages dedupe (§10.3)
  api/            @SpringBootApplication (§4), scheduling/relay/consumers, thin controllers (§4.4)
  contracts/      integration events only (§10.3) — omit while single-service
  tests/          unit + Testcontainers: Postgres always, broker when messaging (§8)
```

Adoption checklist (in order; stop at the step your need actually requires):
- [ ] §10.1 Domain events raised by aggregates, published after commit, listeners idempotent.
- [ ] §10.2 Outbox table + writer port + relay publisher + broker client; aggregate+outbox atomic.
- [ ] §10.3 Versioned integration-event contracts; consumers dedupe via `processed_messages` in the same transaction as their effect.
- [ ] §10.4 Saga/process-manager (or choreography) with persisted state, compensations, timeouts, idempotent transitions.
- [ ] §10.5 Event store + rehydration + projections + snapshots + upcasters — only with a replay/audit requirement.
- [ ] §10.6 Service split per bounded context: DB per service, Contracts module, JWT-only auth coupling, strangler migration.
- [ ] Every hop propagates `correlationId`/`causationId`; every consumer tolerates duplicates and out-of-order delivery; dead-letter + alerting on poison messages.

## 11. Tech stack (reference versions)

- Runtime: Java 21+ (25 LTS in reference), Spring Boot 3.x/4.x, Spring Web MVC, Maven or Gradle.
- CQRS/events: Spring Modulith (events, publication registry) or hand-rolled handlers; Bean Validation; MapStruct; Jackson.
- Persistence: Spring Data JPA + Hibernate, PostgreSQL, Flyway migrations, HikariCP.
- API: springdoc-openapi (Swagger), Actuator health/readiness/liveness, Resilience4j (circuit breakers where needed).
- Auth: Spring Security OAuth2 Resource Server (JWT), external identity authority (issuer/audience via config), roles such as `ADMIN`/`USER`.
- Tests: JUnit 5, Mockito, AssertJ, Spring Boot Test (`@WebMvcTest`, `@SpringBootTest`), Testcontainers (PostgreSQL, RabbitMQ/Kafka).
- Delivery: multi-stage Dockerfile (Eclipse Temurin JRE/JDK), docker-compose (app + `postgres:16-alpine`), GitHub Actions CI → auto-tag → GHCR image.
- Optional (§10): Spring AMQP / Spring Kafka or Modulith publication registry · Testcontainers broker modules · PostgreSQL event store (§10.5, no extra service).
- Platform (§13): Kubernetes + Helm/Kustomize · ingress/Gateway API · S3-compatible object storage (AWS S3 in prod; Adobe S3Mock locally) · Terraform or Pulumi · OpenTelemetry + Prometheus/Grafana/Loki (or cloud equivalents) · GitHub Actions → GHCR/registry → GitOps (Argo CD/Flux) or pipeline deploy. Copy-ready manifests: `references/`; runnable proof: `reference-impl/` (see header note).

## 12. Agent checklist (apply on every task in projects using this blueprint)

- [ ] Respect dependency direction (§2); Domain stays dependency-free (no Spring/JPA).
- [ ] Keep the host split (§4): bootstrap class = process only, `@Configuration` = wiring only, never register layer beans inline in the bootstrap.
- [ ] New use case follows the §6 slice recipe; controller stays thin; handler ends writes in the transaction commit.
- [ ] New errors are typed exceptions (or `Result<T>`) mapped once in `@RestControllerAdvice` — never null bodies, never 500 for expected failures.
- [ ] Validation via Bean Validation + custom validators; unexpected exceptions only via advice → ProblemDetail.
- [ ] Reads: read-only transactions/projections everywhere; writes stamp audit fields via aggregates/repositories.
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
    GW --> SVC1["Service A<br/>Spring Boot · Modulith · JPA"]
    GW --> SVC2["Service B<br/>Spring Boot · Modulith · JPA"]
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
- **Every service is independently deployable and scalable** (§13.2): own image, own manifests, own DB, own migrations, own Actuator health/readiness (§4.2).
- **Configuration is environment-injected, secrets are never in git** (§13.5); the same image runs in every environment (12-factor).
- **Every hop is observable**: `correlationId` (§10) propagates HTTP → handler → outbox → broker → consumer → logs/traces (§13.6).

### 13.1 Repository & environment layout

```
system-root/
├── services/
│   ├── service-a/            # full §2 solution (domain/application/persistence/api/tests/contracts)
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

Environments: `dev` → `staging` → `prod`, promoted by image tag (§13.8), never by rebuilding. Each environment gets its own namespace(s), databases, broker vhost/topic namespace, and bucket prefixes — no shared mutable state between envs.

### 13.2 Kubernetes deployment (per service)

Package with **Helm** (one chart, per-service values — `references/helm-chart/`) or **Kustomize** (base + overlays). Required objects per service:

| Object | Rules |
|---|---|
| `Deployment` | Image from registry by immutable tag (§13.8); `replicas` ≥ 2 in prod; resource `requests`/`limits` (CPU/memory) always set; run as non-root; rolling update strategy |
| Probes | `livenessProbe` → `/actuator/health/liveness`; `readinessProbe` → `/actuator/health/readiness` so unready pods leave rotation without being killed |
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

Graceful shutdown: Spring Boot handles `SIGTERM` (stop readiness, drain in-flight requests, finish outbox relay batches (§10.2), then exit). `terminationGracePeriodSeconds` must exceed your longest request + relay poll. Enable `server.shutdown=graceful` + Actuator readiness shutdown (§4.2).

### 13.3 API gateway / ingress

One entry point (cloud ALB/API Gateway, NGINX/Traefik ingress, or Gateway API with Envoy/Istio — manifests in `references/k8s/base/`) responsible for: TLS termination (cert-manager/ACME or cloud certs), host/path routing to services, request size limits, rate limiting per client/IP, and CORS at the edge (single policy, not per-service permissive CORS).

Auth at the gateway is **pass-through validation only where cheap** (token presence/expiry); authoritative JWT validation stays in each service (§3) so services remain safe when called directly inside the cluster. Forward `Authorization`, `X-Correlation-Id` (generate at edge if absent), and the original `X-Api-Version` untouched. Gateway emits access logs + metrics into §13.6. Internal service-to-service calls bypass the gateway (ClusterIP + mTLS if a service mesh is adopted) but still propagate `correlationId`. Spring Cloud Gateway is an acceptable in-cluster gateway when the platform team prefers a JVM gateway — keep the same semantics.

### 13.4 Data, broker & object-storage operations

**Databases (PostgreSQL per service, §10.6):** managed or operator-run (§13.2); automated backups + point-in-time recovery; connection pooling (PgBouncer or managed proxy; HikariCP sized to `replicas × pool`); migrations run as a **release job** (Flyway) before rollout (§9.7 — never auto-migrate from every replica); expand/contract schema changes (additive first, remove later) so old/new versions coexist during deploys.

**Message broker (one org-wide choice):** RabbitMQ (task/event routing, DLQs), Kafka (event streaming, replay, high throughput), or Azure Service Bus (managed queues/topics). Operate per §10.2/§10.3 contracts: exchanges/topics per service namespace, DLQs with alerting + replay tooling, retention sized to consumer lag, schema discipline via `schemaVersion` (§10.3) — a schema registry (Apicurio/Confluent) is optional; the versioned contracts + consumer-driven contract tests (§8) are mandatory.

**Object storage (S3-compatible):** AWS S3 in prod; Adobe S3Mock locally (§13.9) and optionally in-cluster for dev. Rules:
- **Port + adapter:** Domain defines `FileStoragePort` (put/get/delete/presign); Persistence/Infrastructure implements it over S3 (AWS SDK for Java v2). Application never references the SDK directly.
- **Bucket per service** (or strict prefix per service with bucket policies denying cross-service access); versioning + lifecycle rules (expire temp/orphan objects, transition cold data); server-side encryption at rest.
- **Access pattern:** services store metadata (key, content-type, owner) in their own DB (§10.2 outbox can announce `FileStored`); clients upload/download via **presigned URLs** minted by the owning service (short expiry) — bytes never proxy through the API. Validate content-type/size server-side on completion events.
- **Backups/DR:** bucket replication or cross-region backup per data criticality; DB PITR + broker retention are the recovery levers — document RPO/RTO per service.

### 13.5 Configuration & secrets

- **Non-secret config:** `application.yml` defaults + profile files + K8s `ConfigMap`/env overrides (§4.5 configs read `Environment` — env vars win). Connection strings: prefer discrete env vars (`PGHOST`, `PGPORT`, … §3 Persistence) injected per environment over one opaque string.
- **Secrets:** cloud secret manager (AWS Secrets Manager, Azure Key Vault, GCP Secret Manager) or Vault, delivered via external-secrets operator / CSI driver into K8s `Secret`s. Signing keys (`ISSUER_SIGNING_KEY`), DB/broker passwords, and registry credentials live ONLY there. Rotation: dual-key windows for JWT signing; DB password rotation coordinated with pooler reload.
- **Never** commit secrets, sample keys in dev settings (§9.8), or bake them into images. CI scans for accidental secrets (gitleaks/trufflehog) on every PR.

### 13.6 Observability (traces, metrics, logs, SLOs)

- **Tracing:** Micrometer Tracing + OpenTelemetry exporter in each service (Boot Actuator + `micrometer-tracing-bridge-otel`); export to an OTel Collector (`references/otel/collector-config.yaml`) → Tempo/Jaeger (traces) — `correlationId` (§10) is the trace context carrier across HTTP headers, handlers, outbox payloads, and consumers.
- **Metrics:** Prometheus-compatible `/actuator/prometheus`: RED per endpoint (rate/errors/duration), outbox pending count + oldest age (§10.2), consumer lag + DLQ depth (§10.3), saga stuck-age (§10.4), DB pool saturation, JVM metrics (GC, threads). Dashboards per service (golden signals).
- **Logs:** structured JSON (Logback encoder) → Loki/Elastic/CloudWatch; every log line carries `correlationId`, service, version; no PII/secrets in logs.
- **SLOs & alerts:** per-service availability/latency SLOs with error-budget alerts (page on burn rate, ticket on slow burn); alerts on DLQ growth, outbox age breach, HPA saturation, probe failures, backup failures. Runbooks linked from every alert. Actuator health endpoints (§4.2) feed both K8s probes and uptime checks.

### 13.7 Infrastructure as Code (Terraform / Pulumi)

Everything in §13.2–§13.5 is provisioned by code, per environment (modules in `references/terraform/modules/`):
- **Modules:** network/VPC, K8s cluster (EKS/AKS/GKE or k3d/kind for local), managed Postgres per service, broker (managed or operator values), S3 buckets + policies + lifecycle (§13.4), DNS + certificates, IAM roles per service (least privilege: own DB, own bucket, own broker namespace), secret-manager entries.
- **State:** remote backend with locking (S3+DynamoDB, GCS, or Terraform Cloud); state per environment; PR plans reviewed like code; `apply` only from CI on merge.
- **Local parity:** `kind`/`k3d` + S3Mock + in-cluster or compose Postgres/broker (§13.9) mirror prod shapes (same images, same manifests) — no "works on compose, breaks on K8s" drift. Pin provider/chart versions; upgrade deliberately.

### 13.8 CI/CD & release strategy

Per-service pipeline (GitHub Actions or equivalent — `references/github-actions/ci-cd.yml`), triggered on merge to main:
1. **CI:** `mvn -B verify` (or Gradle `check`) → unit + Testcontainers integration + contract tests → Docker image (multi-stage Temurin, §2) → image scan (Trivy/Grype) → push to registry (GHCR/ECR/ACR) tagged with immutable version (git SHA + semver from `pom.xml` `<version>`, §8 auto-tag pattern).
2. **CD:** update the environment's Helm/Kustomize values (or GitOps repo) to the new tag → Argo CD/Flux (or pipeline `kubectl apply`/`helm upgrade`) syncs → **Flyway migration job** runs (§13.4 expand/contract) → rolling rollout with readiness gates (§13.2).
3. **Promotion:** dev → staging → prod by re-tagging the SAME image; prod requires manual approval (or progressive delivery: canary/Argo Rollouts with metric gates from §13.6, automatic rollback on SLO burn).
4. **Rollback:** redeploy previous tag (manifests are declarative — rollback = previous values); DB rollback only via backward-compatible migrations (§13.4), never by restoring dumps in prod without a rehearsed runbook.

Preview environments (per-PR namespaces with ephemeral DB/broker/bucket) are recommended for services with heavy integration surfaces.

### 13.9 Local development (full system)

`docker-compose.yml` at the system root (§13.1) runs: gateway (optional locally — direct service ports are fine), each service (built from its Dockerfile), one PostgreSQL per service (or one instance, separate databases), the broker (RabbitMQ/Kafka container), S3Mock (S3-compatible mock, §13.4), and optionally the identity provider stub. Per-service compose files may exist for isolated work; the root compose is the source of truth for "run the whole system". Testcontainers (§8) remain the test-time equivalent — same images, no compose needed in CI.

### 13.10 Resilience & security baseline (all services)

- **Resilience:** timeouts on every outbound call (HTTP, DB, broker publish); bounded retries with jittered backoff (Resilience4j; never retry non-idempotent writes without §10.3 dedupe/keys); circuit breaking for synchronous service-to-service calls (§10.6); bulkheads (separate pools/threads for relay vs request paths); load shedding at the gateway (§13.3) before saturation.
- **Security:** TLS everywhere (gateway terminates external; internal mTLS via mesh or cert-manager if required); least-privilege IAM per service (§13.7); NetworkPolicies default-deny (§13.2); image scanning + SBOM in CI (§13.8); dependency scanning (Dependabot/Renovate); audit logging of authZ denials; PII classification per service with encryption at rest (DB, buckets, broker).
- **Data protection:** backups tested by restore drills (§13.4); retention/GDPR deletion flows per service (event-sourced services: crypto-shredding or tombstone events, §10.5); DLQ payloads treated as sensitive data.

### 13.11 System checklist (multi-service projects)

- [ ] Topology (§13.1): services, DBs, broker namespaces, buckets — no shared mutable state across services.
- [ ] K8s (§13.2): Deployment/Service/HPA/probes/resources/PDB/NetworkPolicy per service; managed or operator-run stateful infra; graceful shutdown.
- [ ] Gateway (§13.3): TLS, routing, rate limits, edge CORS, `correlationId` injection.
- [ ] Data ops (§13.4): PITR backups, PgBouncer, Flyway migration jobs (expand/contract), broker DLQ/replay, S3 presigned-URL pattern + lifecycle.
- [ ] Secrets (§13.5): external secret store → K8s Secrets; nothing sensitive in git/images; rotation windows defined.
- [ ] Observability (§13.6): OTel traces/metrics/logs end-to-end, dashboards, SLO alerts with runbooks.
- [ ] IaC (§13.7): Terraform/Pulumi per environment, remote locked state, PR-reviewed plans, local kind/k3d parity.
- [ ] CI/CD (§13.8): build/test/scan/push immutable tags, GitOps or pipeline deploy, Flyway job, canary/rollback rehearsed.
- [ ] Local dev (§13.9): root compose runs the full system; Testcontainers in CI mirror it.
- [ ] Resilience/security (§13.10): timeouts/retries/circuit breakers, default-deny policies, least-privilege IAM, restore drills.
- [ ] Load testing: k6 smoke/load scripts with SLO thresholds (`references/loadtest/k6-smoke.js`), run nightly in CI.
- [ ] Drills & cost: restore/DLQ-replay/chaos drills rehearsed quarterly, per-service cost tags + budget alerts, multi-region decision documented (`references/drills/runbooks.md`).
