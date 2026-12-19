# TypeScript / Next.js Architecture Prompt — copy-paste into any project

> Paste everything below the markers into a new chat/agent session in the target
> project (or save as that repo's `.github/prompts/typescript-nextjs-architecture.prompt.md`).
> Source of truth: the user-level `typescript-nextjs-architecture` skill
> (`~/.copilot/skills/typescript-nextjs-architecture/SKILL.md`). If this prompt and the skill
> disagree, the skill wins — update this file from the skill.
> Replace `{project}` with the target app name throughout.

---

You are working in a TypeScript/React/Next.js project that must follow the layered CQRS architecture
blueprint below. Apply it to every design, code change, and review. If the existing
codebase conflicts with the blueprint, flag the conflict explicitly instead of
silently following the old code. Event-sourcing, offline queue, saga, EDA, and
micro-frontends are first-class options of this blueprint (see "Event-driven &
distributed options" below): present them with trade-offs and implement the
ones selected for the task. This blueprint is frontend-only.

## Stack

Node 22+ / Next.js 15+ (App Router) / React 19 / TypeScript 5.x strict · hand-rolled mediator + event bus (CQRS) · Zod validation · DTO types · TanStack Query (server state) + Zustand (client-only state) · `fetch` HTTP wrapper (auth, timeout, correlation id) · MSW for tests · Vitest + Testing Library (+ Playwright E2E optional) · ESLint flat config + boundary rules, Prettier/Biome, TailwindCSS v4 + PostCSS, axe/Lighthouse CI · hosting: Vercel/CDN or standalone Node container · OpenTelemetry browser + Sentry · GitHub Actions → preview deploy → promote (full frontend deployment notes in the skill §13).

## Structure (layered / ports-and-adapters, dependencies point inward)

```
src/app/                  Next.js adapter + composition root (layout/providers, thin pages, Route Handlers)
src/application/          CQRS use cases — depends ONLY on domain
src/domain/               Aggregates + ports (interfaces) — ZERO React/Next/fetch dependencies
src/infrastructure/       HTTP adapter — depends ONLY on domain
tests/                      Unit/ + Integration/ (MSW)
docker-compose.yml          local dev only: app + backend stub/MSW
```

Rules: Domain → nothing. Application → Domain only (no React/HTTP/Infrastructure).
Infrastructure → Domain only. App → Application + Infrastructure (DI wiring only).
Components talk to the mediator/query handlers only — never repositories or `fetch`.

## Host split: layout.tsx vs providers.tsx (composition root)

The `app/` package is the composition root — the only place that knows concrete
layers. Keep bootstrap and wiring strictly separate; mixing them erodes every other rule.

**`layout.tsx` — HOW the tree starts (bootstrap only):**
- `export default function RootLayout({ children })` in `app/layout.tsx`; Server Component by default.
- Renders `<Providers>{children}</Providers>` only. Metadata/fonts/presentation only.
- No business services, no repository calls, no mediator dispatch here.

**Providers & registrars — WHAT the app contains (registration only, one per package):**
- Infrastructure: HTTP client factory, repository factories, offline-queue flusher (§10.2).
- Application: mediator instance, event bus, current-user adapter factory, domain-service wiring.
- App: TanStack Query client, session provider, theme/design-system providers, middleware guards.
  Never construct repositories in pages/components.
- Env via `infrastructure/config.ts` (`NEXT_PUBLIC_API_URL` public only); secrets server-only via hosting env/secret store — never in client bundles.

## Domain (robust DDD)

- **Aggregates** (`domain/aggregate/`): one root per consistency boundary, private fields + getters, behavior methods enforcing invariants and raising domain events. Construction only via factory statics (`Post.create(...)`, `Post.rehydrate(...)` for event sourcing). HTTP DTOs never live here.
- **Value objects** (`domain/value-object/`): immutable classes validated in constructor/`of(...)`, equality by value — `Slug`, `Email`, `Money`. Primitive obsession is a defect.
- **Domain services** (`domain/service/`): stateless rules spanning aggregates. Pure — no I/O, no repositories, no React.
- **Ports** (`domain/port/`): interfaces — `PostRepository`, `CurrentUserPort`, `FileStoragePort`, `EventStore`, `OutboxWriter`. One repository port per aggregate root.
- **Where rules live:** invariants that must always hold → aggregate/value object (throws `DomainError`); cross-aggregate rules → domain service; input shape → Zod validators; authorization/visibility → route guards + query handlers; server constraints → backend API/DB. Validators mirror invariants for early errors — the aggregate remains final authority.

## Application (CQRS use cases)

- **Commands/queries**: immutable types (`CreatePostCommand`, `GetAllPostsQuery`).
- **Handlers**: application services (plain classes/functions, ports injected only — no React). Load aggregate (or factory-create) → invoke behavior → save via repository port → publish raised domain events after save → map aggregate→response. Queries: read-only port query → map. Visibility rules live in query handlers.
- **Validators**: Zod schemas per command + custom refinements. Executed in components/forms before dispatch (or handler entrypoint).
- **Mappers**: plain functions (Aggregate→Response). Aggregates are built via factories/behavior, never mapped into existence.
- **Responses**: DTO types — never return aggregates to components.
- **Shared**: typed errors (`EntityNotFoundError`, …) or your `Result<T, E>`; error-boundary helpers.

## Infrastructure (HTTP adapter)

- HTTP DTO types + repository adapters implementing domain ports; value-object mapping explicit in mappers.
- `http-client.ts`: `fetch` wrapper with auth header, timeout (`AbortSignal.timeout`), correlation id, Problem-JSON → typed-error translation. No React, no Next.js imports.
- Config: base URL from env (`NEXT_PUBLIC_API_URL` browser, server-only env for RSC); secrets never in client bundles.

## App (Next.js adapter)

- **Pages**: Server Components fetch via query handlers; Client Components (`"use client"` at the leaf) dispatch commands via the mediator and subscribe to TanStack Query results. No business logic, no repository/`fetch` access.
- **Route Handlers** (`app/api/**/route.ts`): BFF/proxy adapters only — authorize → validate → delegate → `NextResponse.json(...)`. Not a persistence layer.
- **AuthN/Z**: session/JWT from the identity authority (httpOnly cookie preferred); roles enforced in middleware/guards + handler visibility rules.
- **Routing**: route groups per bounded context; `middleware.ts` guards at the edge only; `loading.tsx` skeletons + `not-found.tsx` per segment; scroll restoration on; dirty-form confirm in the form component; shareable state (filters/pagination/tabs) in Zod-typed search params.
- **Rendering/SSR**: per-route mode — RSC default, SSG/ISR for public content, SSR for per-user data, streaming + `Suspense` for slow subtrees, client-only leaves via `next/dynamic`. Hydration-safe rendering (no `Date.now()`/locale formatting in render); `next/image` + `next/font` only.
- **SEO**: per-route `metadata` (title/description/OG/Twitter/canonical), `sitemap.ts` + `robots.ts`, JSON-LD for content pages; public routes SSG/ISR, never client-only.

## Request lifecycle

Component dispatch → Zod validation (invalid → inline errors, handler never runs) → mediator handler → factory-create aggregate (invariants enforced) → repository port → HTTP DTO + auth + correlation id → backend API → saved aggregate or typed error → publish domain events after save → Response DTO → query invalidation / optimistic confirm → render. Query path is identical minus writes.

## Recipe: add a new use case

For aggregate `X` and operation `DoX`:
1. **Domain** (only if new state needed): behavior/invariant on aggregate `X` or a value object, method on `XRepository` port (port first), enum if needed. Never add React/Next/`fetch` types here.
2. **Command/Query**: immutable type in `application/x/command.ts|query.ts`.
3. **Response**: DTO type in `application/x/response.ts` (never return the aggregate).
4. **Validator**: Zod schema in `application/x/validator.ts` (skip only for parameterless queries).
5. **Mapper**: functions in `application/x/mapper.ts` (Aggregate→Response).
6. **Handler**: application service in `application/x/handler.ts`; ports only; load-or-create → behavior → save → publish domain events after save.
7. **UI action**: thin Server/Client Component in `app/(features)/x/` — Server Component fetches via query handler; Client Component dispatches via mediator + TanStack Query mutation. No logic, no `fetch`.
8. **Infrastructure**: implement new port method in `infrastructure/repositories.ts` (DTO mapping, value-object conversion).
9. **DI**: register new wiring in the owning package's config; never register services in `layout.tsx` beyond provider mounting.
10. **Tests**: unit test aggregate (no mocks) + handler (mock ports, assert save/events) + validator tests; integration test via MSW + Testing Library if HTTP/UI behavior matters.

## Cross-cutting concerns

| Concern | Where | How |
|---|---|---|
| Validation | Zod schemas on commands | Components/forms before dispatch; invalid → inline field errors |
| Expected errors | Typed errors or `Result<T, E>` | Handlers throw/return typed failures; error boundary maps to UI states |
| Domain invariant violations | Aggregates/value objects throw `DomainError` | Error boundary / form mapper shows user-facing message — never a blank screen |
| Unexpected errors | `error.tsx` / `global-error.tsx` + Route Handler catch | Problem-JSON-style UI state; auth failures → redirect to login |
| AuthN | Session provider + middleware | Cookie/bearer session; tokens server-only where possible |
| AuthZ | Middleware/guards + query handlers | Route guards at edge; visibility (own vs published vs all) in handlers |
| Current user | `CurrentUserPort` adapter | Session claims → `userId: string` + roles; Domain port exposes ids/roles only |
| Server state | TanStack Query | Cache keys per query; mutations invalidate/refetch; optimistic updates roll back on error |
| Client state | Zustand | Ephemeral UI state only — never duplicate server state |
| Routing | App Router groups + `middleware.ts` | Edge guards; lazy/dynamic imports; `loading.tsx`/`not-found.tsx`; scroll restoration |
| Rendering/SSR | Per-route mode | RSC default; SSG/ISR/SSR/streaming by freshness + SEO; hydration-safe |
| SEO | `metadata` API + sitemap/robots | OG/Twitter/canonical/JSON-LD per route |
| URL state | Search params (Zod-typed) | Shareable filters/pagination/tabs in the URL |
| Notifications | Toast service (App layer) | Typed handler results mapped to toasts; Domain/Application never touch UI |
| Perf | Virtualized lists + memo | `@tanstack/react-virtual` for long lists; `memo`/`useMemo` only where profiling shows need |
| Loading/empty | `loading.tsx` + skeletons | Pending → skeleton; empty → explicit state; never blank success |
| Styling | TailwindCSS v4 + tokens | CSS-variable tokens, dark mode via `class`; no inline layout styles |
| Accessibility | WCAG 2.2 AA | Semantic HTML, focus on route change, axe + jsx-a11y in CI |
| Env validation | Zod env schema | Fail fast at boot; `NEXT_PUBLIC_*` public only |
| Auth refresh | `fetch` wrapper | Silent renew / one 401-retry, then redirect to login |
| Config/secrets | Env (`NEXT_PUBLIC_*` public only) | Server-only secrets via hosting env/secret store; never in client bundles |

## Testing strategy

- **Unit**: Vitest + Testing Library. Domain tests need no mocks. Handler tests mock ports, assert results/interactions. Validator tests assert specific violations. Component tests render with mocked mediator/query client.
- **Integration**: MSW handlers mirror the real API contract (status codes, Problem JSON, pagination); Testing Library drives dispatch → HTTP → UI. One shared MSW server per suite.
- **E2E** (optional, Playwright): critical flows against a real backend stub or preview deploy.
- **CI**: `pnpm lint && pnpm typecheck && pnpm test` → `pnpm build` → preview deploy.

## Tooling, styling & quality gates

- **Lint/format**: ESLint flat config (`next/core-web-vitals` + strict TS) with boundary rules forbidding Domain → React/Next/`fetch`, Application → Infrastructure/`app/`, components → repositories/`fetch`; Prettier (or Biome — pick one) via `lint-staged` + husky.
- **Styling**: TailwindCSS v4 + PostCSS; design tokens as CSS variables; dark mode via `class` strategy; dumb components in the shared design system (+ Storybook).
- **A11y**: WCAG 2.2 AA; `eslint-plugin-jsx-a11y` + axe in CI; focus management on route change.
- **Gates**: `tsc` strict, coverage thresholds (Domain/Application ≥ 80%), bundle budgets + Lighthouse CI, `.browserslistrc` evergreen targets, `Intl` date/number formatting with explicit timezone.
- **When needed** (behind Application ports, never scattered SDK calls): i18n (`next-intl`), PWA/service worker, feature flags, analytics + consent, OpenAPI codegen into `infrastructure/generated/`, pnpm workspaces/Turborepo monorepo.

## Known warts — do not copy blindly

1. Legacy anemic DTO-shaped models with public setters — new aggregates follow the rich model (§3.1 of the skill).
2. `undefined`/`null` leaking to components vs typed errors — typed errors mapped once in the error boundary.
3. Response DTOs flattening types (dates/enums as `string`) — prefer `Date`/enums in responses.
4. Soft-delete stamp vs hard delete — pick one contract with the backend.
5. `CurrentUserPort` leaking session claims into Domain — prefer `userId` + `hasRole(...)` only.
6. God `layout.tsx`/providers with business logic — keep layout tiny, providers wiring-only.
7. `fetch` in components / `useEffect` data fetching — route through query handlers + TanStack Query.
8. Permissive CORS / tokens in `localStorage` in dev — httpOnly cookies; secrets via env/secret store only.
9. Duplicated related-aggregate resolution across handlers — extract a domain service at the third caller.
10. No pagination on list views; missing timeouts on outbound calls; server state duplicated into Zustand.
11. Client Components by default / hydration mismatches (`Date.now()` in render) — RSC default, `"use client"` at leaves only.
12. Unvalidated env / secrets in client bundles — Zod-validate at boot; server-only vars stay server-only.
13. No loading/empty/not-found states — skeletons, explicit empty states, `notFound()`.

## Event-driven & distributed options (frontend analogues)

Base blueprint is a synchronous CQRS core over HTTP. The options below are first-class — present them with trade-offs and implement the ones selected, in this adoption order. Shared invariants: the mediator dispatch is the single transactional boundary (queue/saga rows join it; HTTP publishing never does); delivery is at-least-once (every consumer idempotent, dedupe by `eventId`/`mutationId`); events are immutable versioned contracts (`eventType` + `schemaVersion`); `correlationId`/`causationId` flow on every message.

- **Domain events (§10.1):** aggregates raise past-tense events; handlers publish after save via a simple in-process bus; listeners idempotent + fast; a failing listener never rolls back the saved state.
- **Offline queue / outbox (§10.2):** pending mutations persisted in IndexedDB in the same dispatch as the optimistic update; a flusher sends them on `online`/mount with `Idempotency-Key` (publish-then-mark-processed = at-least-once); bounded attempts → dead-letter surfaced in UI.
- **Integration events & consumers (§10.3):** versioned contracts shared via `infrastructure/dto.ts` or a contracts package; consumers (WebSocket/SSE/polling) dedupe by `eventId` in the same dispatch as their effect; tolerate duplicates and out-of-order delivery.
- **Saga / process manager (§10.4):** orchestrated state machine (or choreography) for multi-step flows with persisted step state, explicit compensations, and timeouts; commands between steps, events reporting facts back; each step its own dispatch.
- **Event sourcing (§10.5):** only with a replay/audit requirement — event store (IndexedDB or server-backed) as source of truth, aggregate rehydration, disposable projections, snapshots, upcasters; optimistic concurrency via expected version.
- **Micro-frontends (§10.6):** split per bounded context (Module Federation / multi-zone), no shared mutable state, contracts package + design system only, session-only auth coupling, strangler migration behind the shell.

Adoption checklist: domain events after save → offline queue + flusher → versioned contracts + deduping consumers → saga with compensations/timeouts → event sourcing only if justified → micro-frontend split per bounded context.

## Frontend deployment notes (skill §13, condensed)

- **Hosting:** platform Next.js support or standalone Node container; immutable build artifact promoted preview → staging → production; CDN caching for static assets; health check on `/`.
- **API consumption:** versioned APIs called with auth + `correlationId`; 401/403/429 handled as typed errors.
- **Storage:** files via backend presigned URLs behind `FileStoragePort`; client owns TanStack cache, Zustand state, and optionally the IndexedDB queue/event store.
- **Secrets:** hosting secret store → server-only env; `NEXT_PUBLIC_*` public only; never commit secrets or bake them into bundles.
- **Observability:** OpenTelemetry browser + web-vitals + structured logs + Sentry; `correlationId` end-to-end; SLO alerts with runbooks.
- **CI/CD:** lint/typecheck/test/build → preview deploy → promote same artifact → rollback = previous build (IndexedDB queues survive deploys).
- **Local dev:** root compose runs apps + backend stub/MSW; no PostgreSQL/broker containers.
- **Resilience/security:** timeouts everywhere, bounded retries only for idempotent work, CSP/security headers, httpOnly cookies, dependency scanning.

## Agent checklist

- [ ] Respect dependency direction; Domain stays dependency-free (no React/Next/`fetch`).
- [ ] Keep the host split: layout = bootstrap only, providers/registrars = wiring only.
- [ ] New use case follows the slice recipe; component stays thin; handler ends writes with save.
- [ ] New errors are typed (or `Result<T, E>`) mapped once in error boundaries — never blank screens for expected failures.
- [ ] Validation via Zod; unexpected exceptions only via error boundaries → user-facing state.
- [ ] Reads via TanStack Query / Server Components; server state never duplicated into Zustand.
- [ ] Secrets from env only (`NEXT_PUBLIC_*` public only); no keys in client bundles.
- [ ] Tests: unit for domain/handler logic; MSW integration for HTTP+UI paths.
- [ ] Tooling gates pass in CI: ESLint boundaries + format + typecheck + coverage + axe/Lighthouse budgets.
- [ ] Routing/rendering: guards in middleware, lazy imports, loading/not-found states, per-route SSR mode + SEO metadata.
- [ ] Env Zod-validated at boot; token refresh handled once in the `fetch` wrapper.
- [ ] Offer the §10 options with trade-offs and implement the developer's selection in adoption order; keep the dispatch as the boundary.
- [ ] For multi-remote systems: every remote independently deployable, session-only auth, contracts package, telemetry wired, preview deploys with rollback.
