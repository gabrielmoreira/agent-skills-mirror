# TypeScript / Angular Architecture Prompt — copy-paste into any project

> Paste everything below the markers into a new chat/agent session in the target
> project (or save as that repo's `.github/prompts/typescript-angular-architecture.prompt.md`).
> Source of truth: the user-level `typescript-angular-architecture` skill
> (`~/.copilot/skills/typescript-angular-architecture/SKILL.md`). If this prompt and the skill
> disagree, the skill wins — update this file from the skill.
> Replace `{project}` with the target app name throughout.

---

You are working in a TypeScript/Angular project that must follow the layered CQRS architecture
blueprint below. Apply it to every design, code change, and review. If the existing
codebase conflicts with the blueprint, flag the conflict explicitly instead of
silently following the old code. Event-sourcing, offline queue, saga, EDA, and
micro-frontends are first-class options of this blueprint (see "Event-driven &
distributed options" below): present them with trade-offs and implement the
ones selected for the task. This blueprint is frontend-only.

## Stack

Node 22+ / Angular 19+ (standalone components, signals) / TypeScript 5.x strict · hand-rolled mediator + event bus (CQRS) · Zod validation · DTO types · signals + RxJS (`resource()`/query services) for server state, signals for client-only state · `HttpClient` (functional interceptors, auth, timeout, correlation id) · `HttpTestingController`/MSW for tests · Vitest/Jest + TestBed (+ Playwright/Cypress E2E optional) · `angular-eslint` + boundary rules, Prettier, TailwindCSS v4 (or SCSS + tokens), axe/Lighthouse CI · hosting: CDN/static host or nginx container · OpenTelemetry browser + Sentry · GitHub Actions → preview deploy → promote (full frontend deployment notes in the skill §13).

## Structure (layered / ports-and-adapters, dependencies point inward)

```
src/app/                  Angular adapter + composition root (bootstrap/config, thin components, guards/interceptors)
src/application/          CQRS use cases — depends ONLY on domain
src/domain/               Aggregates + ports (interfaces + InjectionTokens) — ZERO Angular/HttpClient/RxJS dependencies
src/infrastructure/       HttpClient adapter — depends ONLY on domain
tests/                      Unit/ + Integration/ (HttpTestingController/MSW)
docker-compose.yml          local dev only: app + backend stub/MSW
```

Rules: Domain → nothing. Application → Domain only (no Angular/HTTP/Infrastructure).
Infrastructure → Domain only. App → Application + Infrastructure (DI wiring only).
Components talk to facade/handler services only — never repositories or `HttpClient`.

## Host split: main.ts vs app.config.ts (composition root)

The `app/` package is the composition root — the only place that knows concrete
layers. Keep bootstrap and wiring strictly separate; mixing them erodes every other rule.

**`main.ts` — HOW the app starts (bootstrap only):**
- `bootstrapApplication(AppComponent, appConfig)` in `main.ts`.
- Imports `appConfig` from `app.config.ts` only. No business services, no repository calls, no mediator dispatch here.

**Providers & registrars — WHAT the app contains (registration only, one per package):**
- Infrastructure: `HttpClient` factory, repository factories bound to port tokens, offline-queue flusher (§10.2).
- Application: mediator instance, event bus, current-user adapter factory, domain-service wiring.
- App: router, `HttpClient` with functional interceptors, guards, global `ErrorHandler`.
  Never construct repositories in components.
- Env via `infrastructure/config.ts` / `environment.ts`; secrets server-only via hosting env/secret store — never in client bundles.

## Domain (robust DDD)

- **Aggregates** (`domain/aggregate/`): one root per consistency boundary, private fields + getters, behavior methods enforcing invariants and raising domain events. Construction only via factory statics (`Post.create(...)`, `Post.rehydrate(...)` for event sourcing). HTTP DTOs never live here.
- **Value objects** (`domain/value-object/`): immutable classes validated in constructor/`of(...)`, equality by value — `Slug`, `Email`, `Money`. Primitive obsession is a defect.
- **Domain services** (`domain/service/`): stateless rules spanning aggregates. Pure — no I/O, no repositories, no Angular.
- **Ports** (`domain/port/`): interfaces bound via `InjectionToken`s — `PostRepository`, `CurrentUserPort`, `FileStoragePort`, `EventStore`, `OutboxWriter`. One repository port per aggregate root.
- **Where rules live:** invariants that must always hold → aggregate/value object (throws `DomainError`); cross-aggregate rules → domain service; input shape → Zod validators (+ reactive-form validators); authorization/visibility → route guards + query handlers; server constraints → backend API/DB. Validators mirror invariants for early errors — the aggregate remains final authority.

## Application (CQRS use cases)

- **Commands/queries**: immutable types (`CreatePostCommand`, `GetAllPostsQuery`).
- **Handlers**: application services (plain classes/functions, ports injected only — no Angular). Load aggregate (or factory-create) → invoke behavior → save via repository port → publish raised domain events after save → map aggregate→response. Queries: read-only port query → map. Visibility rules live in query handlers.
- **Validators**: Zod schemas per command + custom refinements. Executed in components/forms before dispatch (or handler entrypoint).
- **Mappers**: plain functions (Aggregate→Response). Aggregates are built via factories/behavior, never mapped into existence.
- **Responses**: DTO types — never return aggregates to components.
- **Shared**: typed errors (`EntityNotFoundError`, …) or your `Result<T, E>`; error-handler helpers.

## Infrastructure (HttpClient adapter)

- HTTP DTO types + repository adapters implementing domain ports; value-object mapping explicit in mappers.
- `http-client.ts`: `HttpClient` wrapper with auth header (via interceptor), timeout (`timeout()` operator), correlation id, Problem-JSON → typed-error translation. No component imports.
- Config: base URL from `environment.ts`/env; secrets never in client bundles.

## App (Angular adapter)

- **Components**: smart standalone components delegate to facade/handler services; dumb components render `@Input()`s and emit outputs only. No business logic, no repository/`HttpClient` access. `OnPush` change detection everywhere; `input()`/`output()` signals.
- **Guards & interceptors**: functional `CanActivateFn` guards authorize routes; functional `HttpInterceptorFn` interceptors attach auth/correlation and translate errors — both thin.
- **AuthN/Z**: session/JWT from the identity authority (httpOnly cookie preferred); roles enforced via functional guards + handler visibility rules.
- **Routing**: `app.routes.ts` + lazy feature routes (`loadComponent`/`loadChildren`); functional guards/resolvers; preload strategy (custom, not `PreloadAllModules` by default); wildcard `**` → NotFound; `withInMemoryScrolling` scroll restoration; `CanDeactivateFn` dirty-form guard; shareable state in Zod-typed query params.
- **Rendering/SSR**: CSR default; Angular SSR + hydration or prerendering only for SEO/first-paint routes. Isomorphic repositories; no `window`/`localStorage` outside platform guards; `TransferState` against double-fetching.
- **SEO**: per-route `Title`/`Meta` (description/OG/Twitter/canonical) + JSON-LD; public routes prerendered/SSR, never CSR-only. `NgOptimizedImage` only.

## Request lifecycle

Component dispatch → Zod validation (invalid → inline errors, handler never runs) → mediator handler → factory-create aggregate (invariants enforced) → repository port → HTTP DTO + auth + correlation id → backend API → saved aggregate or typed error → publish domain events after save → Response DTO → signal update / cache invalidation → render. Query path is identical minus writes.

## Recipe: add a new use case

For aggregate `X` and operation `DoX`:
1. **Domain** (only if new state needed): behavior/invariant on aggregate `X` or a value object, method on `XRepository` port (port first), enum if needed. Never add Angular/`HttpClient`/RxJS types here.
2. **Command/Query**: immutable type in `application/x/command.ts|query.ts`.
3. **Response**: DTO type in `application/x/response.ts` (never return the aggregate).
4. **Validator**: Zod schema in `application/x/validator.ts` (skip only for parameterless queries).
5. **Mapper**: functions in `application/x/mapper.ts` (Aggregate→Response).
6. **Handler**: application service in `application/x/handler.ts`; ports only; load-or-create → behavior → save → publish domain events after save.
7. **UI action**: thin smart component in `app/features/x/` — delegates to facade/handler, renders signal state; dumb children render inputs only. No logic, no `HttpClient`.
8. **Infrastructure**: implement new port method in `infrastructure/repositories.ts` (DTO mapping, value-object conversion).
9. **DI**: register new wiring in the owning package's config; never register services in `main.ts` beyond bootstrap.
10. **Tests**: unit test aggregate (no mocks) + handler (mock ports, assert save/events) + validator tests; integration test via `HttpTestingController`/MSW + TestBed if HTTP/UI behavior matters.

## Cross-cutting concerns

| Concern | Where | How |
|---|---|---|
| Validation | Zod schemas on commands (+ reactive-form validators) | Components/forms before dispatch; invalid → inline field errors |
| Expected errors | Typed errors or `Result<T, E>` | Handlers throw/return typed failures; `ErrorHandler`/form mapper maps to UI states |
| Domain invariant violations | Aggregates/value objects throw `DomainError` | Global `ErrorHandler` / form mapper shows user-facing message — never a blank screen |
| Unexpected errors | Global `ErrorHandler` + HTTP error interceptor | Problem-JSON-style UI state; auth failures → redirect to login |
| AuthN | Auth interceptor + guards | Bearer/cookie session; tokens handled server-side where possible |
| AuthZ | Functional guards + query handlers | `CanActivateFn` at edge; visibility (own vs published vs all) in handlers |
| Current user | `CurrentUserPort` adapter | Session claims → `userId: string` + roles; Domain port exposes ids/roles only |
| Server state | Signals + RxJS (`resource()`/query services) | Cache keys per query; mutations invalidate/refetch; optimistic updates roll back on error |
| Client state | Signals (component/store services) | Ephemeral UI state only — never duplicate server state |
| Routing | `app.routes.ts` + lazy features | Functional guards/resolvers; preload strategy; wildcard 404; scroll restoration |
| Rendering/SSR | Per-route mode | CSR default; SSR/prerender for SEO routes; isomorphic repositories |
| SEO | `Title`/`Meta` + SSR | OG/Twitter/canonical/JSON-LD per route |
| URL state | Query params (Zod-typed) | Shareable filters/pagination/tabs in the URL |
| Notifications | Toast service (`core/`) | Typed handler results mapped to toasts; Domain/Application never touch UI |
| Perf | Virtual scroll + `OnPush` | `@angular/cdk/scrolling` for long lists; `OnPush` everywhere (zoneless-ready) |
| Loading/empty | Skeleton components | Pending → skeleton; empty → explicit state; never blank success |
| Styling | TailwindCSS v4 or SCSS + tokens | CSS-variable tokens, dark mode via `class`; feature styles scoped |
| Accessibility | WCAG 2.2 AA | Semantic templates, focus on route change, axe + template a11y rules in CI |
| Env validation | Zod env schema | Fail fast at bootstrap; public config only in bundles |
| Auth refresh | Auth interceptor | Silent renew / one 401-retry, then redirect to login |
| Config/secrets | Environment files + runtime config | Public values only in bundles; server-only secrets via hosting env/secret store |

## Testing strategy

- **Unit**: Vitest/Jest + TestBed. Domain tests need no mocks. Handler tests mock ports, assert results/interactions. Validator tests assert specific violations. Component tests use TestBed with mocked facade services.
- **Integration**: `HttpTestingController` (or MSW) handlers mirror the real API contract (status codes, Problem JSON, pagination); TestBed drives dispatch → HTTP → UI. One shared mock server per suite.
- **E2E** (optional, Playwright/Cypress): critical flows against a real backend stub or preview deploy.
- **CI**: `pnpm lint && pnpm typecheck && pnpm test` → `ng build` → preview deploy.

## Tooling, styling & quality gates

- **Lint/format**: `angular-eslint` flat config (recommended + strict TS + template rules) with boundary rules forbidding Domain → Angular/`HttpClient`/RxJS, Application → Infrastructure/`app/`, components → repositories/`HttpClient`; Prettier via `lint-staged` + husky.
- **Styling**: TailwindCSS v4 (preferred) or SCSS + design tokens as CSS variables; dark mode via `class` strategy; dumb components in the shared UI library (+ Storybook).
- **A11y**: WCAG 2.2 AA; template a11y rules + axe in CI; focus management on route change.
- **Gates**: `tsc` strict, coverage thresholds (Domain/Application ≥ 80%), `angular.json` bundle budgets + Lighthouse CI, `.browserslistrc` evergreen targets, `Intl` date/number formatting with explicit timezone, `OnPush` everywhere (zoneless-ready).
- **When needed** (behind Application ports, never scattered SDK calls): i18n (`$localize`/Transloco), PWA (`@angular/service-worker`), feature flags, analytics + consent, OpenAPI codegen into `infrastructure/generated/`, Nx monorepo.

## Known warts — do not copy blindly

1. Legacy anemic DTO-shaped models with public setters — new aggregates follow the rich model (§3.1 of the skill).
2. `undefined`/`null` leaking to components vs typed errors — typed errors mapped once in the `ErrorHandler`.
3. Response DTOs flattening types (dates/enums as `string`) — prefer `Date`/enums in responses.
4. Soft-delete stamp vs hard delete — pick one contract with the backend.
5. `CurrentUserPort` leaking session claims into Domain — prefer `userId` + `hasRole(...)` only.
6. God `main.ts`/`app.config.ts` with business logic — keep bootstrap tiny, providers wiring-only.
7. `HttpClient` in components / `subscribe()` sprawl — route through query handlers + facade services; prefer signals/`async` pipe.
8. Permissive CORS / tokens in `localStorage` in dev — httpOnly cookies; secrets via env/secret store only.
9. Duplicated related-aggregate resolution across handlers — extract a domain service at the third caller.
10. No pagination on list views; missing timeouts on outbound calls; server state duplicated into component signals.
11. Default change detection / browser-only APIs in shared code — `OnPush` everywhere; platform guards for `window`/`localStorage`.
12. Unvalidated env / secrets in bundles — Zod-validate at bootstrap; public config only.
13. No loading/empty/not-found states — skeletons, explicit empty states, wildcard NotFound route.

## Event-driven & distributed options (frontend analogues)

Base blueprint is a synchronous CQRS core over HTTP. The options below are first-class — present them with trade-offs and implement the ones selected, in this adoption order. Shared invariants: the mediator dispatch is the single transactional boundary (queue/saga rows join it; HTTP publishing never does); delivery is at-least-once (every consumer idempotent, dedupe by `eventId`/`mutationId`); events are immutable versioned contracts (`eventType` + `schemaVersion`); `correlationId`/`causationId` flow on every message.

- **Domain events (§10.1):** aggregates raise past-tense events; handlers publish after save via a simple in-process bus; listeners idempotent + fast; a failing listener never rolls back the saved state.
- **Offline queue / outbox (§10.2):** pending mutations persisted in IndexedDB in the same dispatch as the optimistic update; a flusher sends them on `online`/bootstrap with `Idempotency-Key` (publish-then-mark-processed = at-least-once); bounded attempts → dead-letter surfaced in UI.
- **Integration events & consumers (§10.3):** versioned contracts shared via `infrastructure/dto.ts` or a contracts package; consumers (WebSocket/SSE/polling) dedupe by `eventId` in the same dispatch as their effect; tolerate duplicates and out-of-order delivery.
- **Saga / process manager (§10.4):** orchestrated state machine (or choreography) for multi-step flows with persisted step state, explicit compensations, and timeouts; commands between steps, events reporting facts back; each step its own dispatch.
- **Event sourcing (§10.5):** only with a replay/audit requirement — event store (IndexedDB or server-backed) as source of truth, aggregate rehydration, disposable projections, snapshots, upcasters; optimistic concurrency via expected version.
- **Micro-frontends (§10.6):** split per bounded context (Module Federation), no shared mutable state, contracts package + design system only, session-only auth coupling, strangler migration behind the shell.

Adoption checklist: domain events after save → offline queue + flusher → versioned contracts + deduping consumers → saga with compensations/timeouts → event sourcing only if justified → micro-frontend split per bounded context.

## Frontend deployment notes (skill §13, condensed)

- **Hosting:** static host/CDN or `nginx:alpine` container serving the `ng build` output; immutable build artifact promoted preview → staging → production; SPA fallback routing; health check on `/`.
- **API consumption:** versioned APIs called with auth + `correlationId`; 401/403/429 handled as typed errors.
- **Storage:** files via backend presigned URLs behind `FileStoragePort`; client owns query caches, signal stores, and optionally the IndexedDB queue/event store.
- **Secrets:** hosting secret store → runtime config; public config only in bundles; never commit secrets or bake them into bundles.
- **Observability:** OpenTelemetry browser + structured logs + Sentry; `correlationId` end-to-end; SLO alerts with runbooks.
- **CI/CD:** lint/typecheck/test/build → preview deploy → promote same artifact → rollback = previous build (IndexedDB queues survive deploys).
- **Local dev:** root compose runs apps + backend stub/MSW; no PostgreSQL/broker containers.
- **Resilience/security:** timeouts everywhere, bounded retries only for idempotent work, CSP/security headers, httpOnly cookies, dependency scanning.

## Agent checklist

- [ ] Respect dependency direction; Domain stays dependency-free (no Angular/`HttpClient`/RxJS).
- [ ] Keep the host split: bootstrap = process only, providers/registrars = wiring only.
- [ ] New use case follows the slice recipe; component stays thin; handler ends writes with save.
- [ ] New errors are typed (or `Result<T, E>`) mapped once in the global `ErrorHandler` — never blank screens for expected failures.
- [ ] Validation via Zod + reactive-form validators; unexpected exceptions only via `ErrorHandler` → user-facing state.
- [ ] Reads via query/facade services + signals; server state never duplicated into component signals.
- [ ] Secrets from env only; no keys in client bundles.
- [ ] Tests: unit for domain/handler logic; `HttpTestingController`/MSW integration for HTTP+UI paths.
- [ ] Tooling gates pass in CI: `angular-eslint` boundaries + format + typecheck + coverage + axe/Lighthouse budgets.
- [ ] Routing/rendering: lazy routes + guards/resolvers, loading/not-found states, per-route CSR/SSR mode + SEO metadata.
- [ ] Env Zod-validated at bootstrap; token refresh handled once in the auth interceptor.
- [ ] Offer the §10 options with trade-offs and implement the developer's selection in adoption order; keep the dispatch as the boundary.
- [ ] For multi-remote systems: every remote independently deployable, session-only auth, contracts package, telemetry wired, preview deploys with rollback.
