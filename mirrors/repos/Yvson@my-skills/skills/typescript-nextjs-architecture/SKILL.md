---
name: typescript-nextjs-architecture
description: Generic TypeScript/React/Next.js frontend architecture blueprint — layered/ports-and-adapters, robust DDD on the client (rich domain model, value objects, invariants), CQRS with a hand-rolled mediator, Server Components + Route Handlers as inbound adapters, TanStack Query for server state, Zustand for client state, Zod validation, and the app-router composition split (layout.tsx / providers / middleware). Use when scaffolding a new Next.js app, adding a feature slice (Command/Query/Handler/Validator/Mapper/Response), wiring Server/Client Component boundaries, reviewing layer boundaries, or deciding whether to adopt event-sourcing-style client state, outbox-style offline queues, saga-style multi-step flows, or micro-frontends.
metadata:
  namespace: typescript-nextjs
  topic: architecture
---

# TypeScript / React / Next.js Architecture Blueprint

> Generic, project-agnostic blueprint for Next.js frontends (App Router,
> React 19, TypeScript strict, Node 22+). Sibling of
> `dotnet-layered-cqrs-architecture`, `java-spring-layered-cqrs-architecture`,
> `java-quarkus-layered-cqrs-architecture`, and
> `python-flask-layered-cqrs-architecture` — same architecture, frontend idioms.
> Replace `{project}` with the target package/app name everywhere
> (e.g. `{project}-web`, `{project}-domain`, `{project}-application`).
> A copy-paste prompt distilled from this skill lives at
> `~/.copilot/prompts/typescript-nextjs-architecture.prompt.md` (user-level)
> and `prompts/typescript-nextjs-architecture.prompt.md` (repo) —
> keep the two in sync; this file wins on conflict.
>
> **Scope — frontend only.** This blueprint covers the browser/SSR client: UI,
> client-side domain model, use cases, and the HTTP boundary to a backend.
> §10/§13 here are the frontend analogues (offline queues, multi-step flows,
> micro-frontends). The code sketches in §3/§6/§10 are the copy-ready material.
> CQRS-lite (command/query separation) is a pattern inside this blueprint
> (§0, §10), not part of the skill name — there is no separate read/write
> store on the client.

## 0. Pattern inventory — what this blueprint includes

| Pattern | Included? | Notes |
|---|---|---|
| Layered Architecture (UI → Application → Domain ← Infrastructure) | ✅ Yes | `app/` (Next.js adapter) → `application/` → `domain/` ← `infrastructure/`; see §2 dependency graph |
| Ports & Adapters (hexagonal, pragmatic) | ✅ Partial | Domain defines ports (`PostRepository`, `CurrentUserPort`, `ClockPort`); Infrastructure implements them over HTTP. Inbound ports are application commands/queries, not components. |
| DDD | ✅ Yes (robust) | Rich client-side domain model: aggregates with private fields + behavior methods and enforced invariants; value objects (`Slug`, `Email`, `Money`); domain services for cross-aggregate rules; ubiquitous language. Full model in §3.1. |
| CQRS | ✅ Yes (single-model) | Command/query separation with dedicated handlers behind a hand-rolled mediator (no MediatR equivalent ships with Next.js). Same API model for read/write by default; read-model split with event-sourced client state (§10.5). |
| Repository + Unit of Work | ✅ Yes (adapted) | Repository ports per aggregate root over HTTP; Unit of Work = one mediator dispatch = one logical transaction (optimistic updates + rollback on the client, one HTTP call on the wire). |
| Event Sourcing | ✅ Yes (available) | Event log as client source of truth, aggregate rehydration, projections/read models, snapshots, upcasters. Full implementation in §10.5. |
| Transactional Outbox | ✅ Yes (available, as offline queue) | Pending-mutation queue persisted in IndexedDB/localStorage, written in the same dispatch as the optimistic update + relay flusher + backend API. Full implementation in §10.2. |
| Saga / Process Manager | ✅ Yes (available) | Orchestrated multi-step flows (multi-step forms, checkout, publish wizards) with persisted step state, compensations, timeouts. Full implementation in §10.4. |
| Micro-frontends | ✅ Yes (available) | Module-Federation / multi-zone deployment of this same layering per bounded context: independent deploy, integration via events/props contracts, shared design system only. Full implementation in §10.6. |
| Event-Driven Architecture | ✅ Yes (available) | Domain events in-process via a simple event bus (§10.1) plus integration events over WebSocket/SSE/polling with idempotent consumers (§10.3). |
| Vertical-slice-ish feature folders | ✅ Yes | `command/query/handler/validator/mapper/response` grouped by aggregate inside Application; components grouped by feature inside `app/`/`components/`. |
| Server Components / Route Handlers | ✅ Yes | RSC for data-fetching reads, Route Handlers (`route.ts`) as thin inbound adapters mirroring controllers; Client Components only where interactivity/state requires (§3, §4.4). |
| Object storage (S3-compatible) | ✅ Yes (available) | File upload/download via a Domain port + Infrastructure adapter (presigned URLs from the backend); §13.4. |
| Observability | ✅ Yes | OpenTelemetry browser SDK, web-vitals, structured client logs, error tracking (Sentry). §13.6. |
| CI/CD delivery | ✅ Yes | Lint/typecheck/test/build → preview deploy → promote. §13.8. |
| Linting & formatting | ✅ Yes | ESLint (flat config) + Prettier (or Biome); boundary rules enforce §2. §8.1. |
| Styling (TailwindCSS) | ✅ Yes | TailwindCSS v4 + PostCSS, design tokens, dark mode via `class` strategy. §8.1. |
| Accessibility | ✅ Yes | WCAG 2.2 AA, semantic HTML, focus management, axe checks in CI. §8.1. |
| Routing | ✅ Yes | App Router route groups, `middleware.ts` guards, lazy loading, `loading.tsx`/`not-found.tsx`, scroll restoration. §4.4. |
| SSR / rendering modes | ✅ Yes | RSC-first; SSG/ISR/SSR/streaming per route; hydration discipline. §4.6. |
| SEO / metadata | ✅ Yes | `metadata` API, Open Graph, sitemap/robots, JSON-LD. §4.6. |
| i18n / l10n | ✅ Yes (available) | `next-intl` (or `react-i18next`), locale routing, RTL. §8.1. |
| PWA | ✅ Yes (available) | Service worker + web-app manifest; offline queue (§10.2) is the data half. §8.1. |
| Feature flags | ✅ Yes (available) | Server/client flag evaluation behind a port; never scatter SDK calls. §8.1. |
| Analytics | ✅ Yes (available) | Product analytics behind a port + consent gating; errors via Sentry (§13.6). §8.1. |
| OpenAPI codegen | ✅ Yes (available) | Generated DTOs/clients in Infrastructure; domain mapping stays hand-written. §8.1. |
| Monorepo | ✅ Yes (available) | pnpm workspaces / Turborepo; layer packages keep §2 boundaries. §8.1. |

**Rule for agents:** event-sourcing, outbox-style offline queue, saga/process-manager, EDA, and
micro-frontends are first-class options of this blueprint (§10) — present them to
the developer as choices with their trade-offs, and implement the ones the
developer selects (in the §10.7 adoption order). Never silently impose or
silently omit them: state which options are in play for the task at hand.

## 1. Principles

1. **Dependencies point inward.** Domain knows nothing (no React, no `fetch`, no Next.js on aggregates — HTTP mapping lives in Infrastructure); Application knows Domain; Infrastructure knows Domain; `app/` (UI + composition root) knows Application + Infrastructure (wiring only).
2. **One use case = one vertical slice.** Command/Query → Handler (application service) → Validator → Mapper → Response, grouped by aggregate. Components stay thin: render props/state, dispatch, map result/error → UI. Server Components fetch via query handlers; Client Components dispatch commands and subscribe to query results.
3. **Handlers orchestrate, aggregates decide, repositories fetch/persist.** Business rules and invariants live on aggregates/entities and value objects (§3.1); application services load an aggregate, invoke its behavior, and save via repository ports — they never reach into private fields or re-implement domain rules. No React/Next.js/HTTP types leak into Domain/Application contracts (except the current-user port exposing session claims — known pragmatic leak, see §9).
4. **Fail with typed results/exceptions, validate at the edge, translate once.** Expected failures are typed domain/application errors or a `Result<T, E>` type you own; Zod validation guards input at the component/form boundary and again in handlers; one error boundary + one `route.ts` error mapper translate everything to a consistent UI/HTTP shape.
5. **Explicit dispatch boundary.** The mediator dispatch is the transaction boundary: optimistic update → HTTP call → confirm or rollback. Queries are read-only and never mutate domain state.
6. **Real HTTP contract in tests.** Component/integration tests run against MSW handlers that mirror the real API contract, not hand-waved `fetch` mocks (§8).
7. **Each layer owns its wiring.** `layout.tsx`/`providers.tsx` only assemble; feature registrars, the mediator, and repository factories live in their owning package (§4).
8. **Rendering mode is a per-route decision.** RSC/SSG/ISR/SSR/streaming chosen per route by data freshness and SEO need (§4.6); Client Components are leaves, never the default.
9. **Tooling enforces the architecture.** ESLint boundary rules, typecheck, tests, and a11y checks run in CI (§8.1) — §2 is verified by machines, not code review alone.

## 2. Solution & folder structure

```
{project}/                                # project root (package.json, pnpm workspace optional)
├── package.json                          # dependencies, scripts (lint/typecheck/test/build)
├── tsconfig.json                         # strict, path aliases (@domain/*, @application/*, ...)
├── eslint.config.mjs                     # flat config + boundary rules (§8.1)
├── .prettierrc / biome.json              # formatting (pick one, §8.1)
├── postcss.config.mjs                    # TailwindCSS v4 pipeline (§8.1)
├── .browserslistrc                       # browser support matrix (§8.1)
├── next.config.ts                        # Next.js config (images, rewrites, experimental flags)
├── docker-compose.yml                    # local dev only: app + backend stub/MSW (§13.9)
├── infra/                                # 🛠️ Platform pointers (§13) — not imported by any package
│   └── README.md                         #   hosting notes; real IaC lives in the backend/platform repo
├── src/
│   ├── domain/                           # 💎 Core — ZERO React/Next/fetch dependencies
│   │   ├── aggregate/                    #   AggregateRoot, Post aggregate (§3.1)
│   │   ├── value-object/                 #   Slug, Email, Money — validated, immutable (§3.1)
│   │   ├── service/                      #   domain services: rules spanning aggregates (§3.1)
│   │   ├── event/                        #   domain events raised by aggregates (§10.1)
│   │   ├── enums.ts                      #   e.g. PostStatus { Draft, Published }
│   │   └── port/                         #   Ports (interfaces): PostRepository, CurrentUserPort, ...
│   ├── application/                      # 🧠 Use cases (CQRS) — depends ONLY on domain
│   │   ├── post/                         #   one folder per aggregate
│   │   │   ├── command.ts                #   CreatePostCommand, PublishPostCommand (types)
│   │   │   ├── query.ts                  #   GetAllPostsQuery, GetFeedQuery
│   │   │   ├── handler.ts                #   application services (one per use case)
│   │   │   ├── validator.ts              #   Zod schemas per command
│   │   │   ├── mapper.ts               #   Aggregate→Response mappers
│   │   │   └── response.ts               #   DTO types (never return aggregates to UI)
│   │   ├── config.ts                     #   wiring helpers (event bus, current-user adapter)
│   │   └── shared/                       #   errors, Result, helpers
│   ├── infrastructure/                   # 🔌 Adapter: HTTP outbound — depends ONLY on domain
│   │   ├── http-client.ts                #   fetch wrapper (auth header, timeout, correlation id)
│   │   ├── repositories.ts               #   adapters implementing domain ports
│   │   ├── outbox.ts                     #   offline queue (§10.2, when adopted)
│   │   └── config.ts                     #   base URL / env wiring
│   └── app/                              # 🚪 Adapter: Next.js inbound + composition root
│       ├── layout.tsx                    #   root layout: providers ONLY (see §4.1)
│       ├── loading.tsx / not-found.tsx   #   pending + 404 states (§4.4)
│       ├── globals.css                   #   Tailwind entry + design tokens (§8.1)
│       ├── sitemap.ts / robots.ts        #   SEO (§4.6)
│       ├── providers.tsx                 #   QueryClient, mediator, session providers
│       ├── middleware.ts                 #   auth guard / redirects (edge, wiring only)
│       ├── api/                          #   Route Handlers (thin, §4.4) — BFF/proxy only
│       │   └── posts/route.ts
│       ├── (features)/                   #   route groups per bounded context
│       │   └── posts/page.tsx            #   Server Component: fetch via query handler
│       └── components/                   #   shared UI (design system) — no domain logic
└── tests/                                # 🧪 Vitest + Testing Library + MSW
    ├── unit/                             #   domain/, handler/, validator/, component/
    └── integration/                      #   MSW-backed flows (dispatch → HTTP → UI)
```

### Dependency graph (enforced by imports — verify before adding any)

```mermaid
flowchart TD
    APP["app/<br/>Next.js adapter + composition root"]
    APL["application/<br/>CQRS use cases"]
    DOM["domain/<br/>aggregates + ports (no deps)"]
    INF["infrastructure/<br/>HTTP adapter"]
    TST["tests"]
    APP --> APL
    APP --> INF
    APL --> DOM
    INF --> DOM
    TST --> APP
    TST --> APL
    TST --> DOM
    TST --> INF
```

Forbidden: Domain → anything (no `react`, no `next/*`, no `fetch` on aggregates); Application → Infrastructure/`app/`/HTTP DTOs; Infrastructure → Application/`app/`; components → repositories/`fetch` (mediator/query handlers only).

## 3. Layer responsibilities

### Domain (`src/domain`) — the core (robust DDD, §3.1)
- `AggregateRoot`: `id: string` (private `#id` + getter), audit `createdAt`/`updatedAt`/`deletedAt`, collected domain events (§10.1). Identity assigned by factory methods (`Post.create(...)`), never by setters/constructors called directly.
- **Aggregates** (`aggregate/`): one root per consistency boundary, private fields (`#title` + getter), behavior methods enforcing invariants and raising domain events. Child entities/value objects reachable only through the root. HTTP DTO annotations do NOT live here — Infrastructure maps via separate DTO types adapted to domain ports (see §3.1 HTTP consequences).
- **Value objects** (`value-object/`): immutable classes validated in the constructor/factory, equality by value — e.g. `Slug`, `Email`, `Money`, `DateRange`. Primitive obsession is a defect.
- **Domain services** (`service/`): stateless rules spanning aggregates. Pure domain logic — no I/O, no repositories, no React.
- Ports: TypeScript interfaces — `PostRepository`, `CurrentUserPort`, `FileStoragePort` (§13.4), `EventStore` (§10.5), `OutboxWriter` (§10.2). One repository port per aggregate root.
- Full modeling rules and sketches: §3.1.

#### 3.1 Robust DDD modeling (Domain)

The Domain is a rich model, not a data bag. Every rule below is mandatory for new code; handlers and validators complement the model, they never replace it.

**Building blocks**

| Block | Where | Rules |
|---|---|---|
| Aggregate root | `domain/aggregate/` | One per consistency boundary; only entry point for changes; private fields; behavior methods enforce invariants + raise events; repositories load/save roots only |
| Entity (child) | inside its aggregate | Identity by `string` id; no public setters; mutated only via root methods; never referenced from another aggregate (use ids) |
| Value object | `domain/value-object/` | Immutable class; validated in constructor/`of(...)`; equality by value; no identity; replace-don't-mutate |
| Domain service | `domain/service/` | Stateless; logic spanning aggregates; pure (no I/O/repos/clock unless injected as domain concept) |
| Domain event | `domain/event/` | Past-tense fact raised by aggregates (§10.1); carries ids + facts, never behavior |
| Specification (optional) | `domain/service/` or `domain/specification/` | Encapsulated predicates reused by repos/handlers (HTTP query filters live in Infrastructure; domain specs are pure predicates) |

**Aggregate design rules**
1. **One aggregate per dispatch.** A handler loads one root, calls behavior, saves. Cross-aggregate consistency is eventual (§10.3/§10.4), never multi-root in one dispatch.
2. **Invariants live on the aggregate.** Behavior methods validate preconditions and throw `DomainError` on violation — invalid state must be unrepresentable through the public API.
3. **No public setters.** Construction only via factory statics (`Post.create(...)`, `Post.rehydrate(...)` for §10.5) or Infrastructure materialization (`Post.fromDto(...)` adapters in Infrastructure).
4. **References by id across aggregates.** `authorId` is a `string` (owner from session, no embedded User aggregate); collections inside one aggregate are owned by the root.
5. **Behavior raises events.** State-changing methods register domain events (§10.1); handlers publish after save — aggregates never publish directly.
6. **Ubiquitous language.** Names, methods (`publish()`, `rename()`, `assignTag()`), and error messages use business vocabulary — same words in API contracts, tests, and docs.

**Value object sketch**

```typescript
// domain/value-object/slug.ts
export class Slug {
  private constructor(private readonly _value: string) {
    if (_value.length < 3 || _value.length > 255 || _value !== slugify(_value)) {
      throw new DomainError(`Invalid slug: ${_value}`);
    }
  }
  static of(raw: string): Slug { return new Slug(slugify(raw)); }
  static fromExisting(value: string): Slug { return new Slug(value); }
  get value(): string { return this._value; }
  equals(other: Slug): boolean { return this._value === other._value; }
  toString(): string { return this._value; }
}
```

**Rich aggregate sketch**

```typescript
// domain/aggregate/post.ts
export class Post extends AggregateRoot {
  #title = "";
  #slug: Slug | null = null;
  #summary = "";
  #body = "";
  #status: PostStatus = PostStatus.Draft;
  #authorId: string | null = null;

  private constructor() { super(); }

  static create(title: string, slug: Slug, summary: string, body: string, authorId: string): Post {
    Post.guardTitle(title);
    const post = new Post();
    post.#id = crypto.randomUUID();
    post.#title = title; post.#slug = slug;
    post.#summary = summary; post.#body = body;
    post.#authorId = authorId; post.#status = PostStatus.Draft;
    post.stampCreated();
    post.registerEvent(new PostCreated(post.id, post.authorId));
    return post;
  }

  publish(when: Date): void {
    if (this.#status === PostStatus.Published) throw new DomainError("Post is already published.");
    if (!this.#body.trim()) throw new DomainError("Cannot publish a post without a body.");
    this.#status = PostStatus.Published;
    this.stampUpdated();
    this.registerEvent(new PostPublished(this.id, this.authorId, when));
  }
  // rename(...), etc. — each guards invariants, then mutates. Read-only getters only.
}
```

**Domain services** — rules no single aggregate owns (tag resolution, slug-uniqueness policy). Pure and synchronous; handlers supply loaded aggregates/ids and persist results.

**Where rules live (defense in depth)**

| Rule kind | Home | Example |
|---|---|---|
| Invariants that must ALWAYS hold | Aggregate / value object (throws `DomainError`) | Slug format, cannot publish empty body |
| Cross-aggregate rules | Domain service | Tag resolution/dedup |
| Input shape | Zod validators | Required fields, max lengths — fast feedback at the form/component edge |
| Authorization / visibility | Route guards + query handlers | Roles at edge; Admin=all / User=own / Anonymous=published in handlers |
| Server constraints | Backend API checks | Field types/lengths, uniqueness, referential rules enforced by the API |

Validators mirror aggregate invariants for early errors — the aggregate remains final authority.

**HTTP consequences (Infrastructure layer)**
- Domain stays annotation-free: HTTP DTO types live in Infrastructure (`dto.ts`) adapted to domain ports. Map value objects explicitly (`Slug` ↔ `string`) in mappers.
- API contract versions (`/api/v1/...`) own the wire shape; DTO fields are explicit and versioned with the backend — never serialize aggregates directly.
- `DomainError` surfaces through the error boundary / route error mapper as a user-facing message — never a blank screen or unhandled rejection (§7).

**Testing the model**
- Unit-test aggregates directly (no mocks): factory guards, behavior happy paths + violations, events raised. Value-object tests per rule.
- Handler tests mock ports and assert orchestration (load → behavior → save), not domain rules.
- Mirror folders: `tests/unit/domain/`, `tests/unit/value-object/`.

### Application (`src/application`) — use cases
- **Commands/queries** are immutable types (`CreatePostCommand`, `GetAllPostsQuery`). Naming: `Create{Aggregate}Command`, `GetAll{Aggregate}Query`, …
- **Handlers** are application services (plain classes/functions, constructor-injected with ports only — no React). Pattern: load aggregate (or factory-create) → invoke behavior → save via repository port → publish raised domain events (§10.1) → map aggregate→response. Queries: read-only port query → map. Visibility rules live in query handlers.
- **Validators**: Zod schemas per command + custom refinements for cross-field rules. Executed in components/forms before dispatch (or in the handler entrypoint).
- **Mappers**: plain functions (Aggregate→Response). Request values feed factories/behavior — aggregates are never mapped into existence.
- **Responses**: DTO types — never return aggregates to components.
- **Shared**: typed errors (`EntityNotFoundError`, `EntityAlreadyExistsError` : `Error` or your `Result<T, E>`), error-boundary helpers, helpers (slug logic lives in the `Slug` value object, §3.1).
- **DI/config** (`config.ts`): wiring helpers (event bus instance, current-user adapter factory). Session/JWT config lives in `app/` (§4.5) — Application depends only on the `CurrentUserPort`.

### Infrastructure (`src/infrastructure`) — HTTP adapter
- HTTP DTO types + repository adapters implementing domain ports; value-object mapping explicit in mappers.
- `http-client.ts`: `fetch` wrapper with auth header, timeout (`AbortSignal.timeout`), correlation id, and Problem-JSON → typed-error translation. No React, no Next.js imports.
- **DI/config** (`config.ts`): base URL from env (`NEXT_PUBLIC_API_URL` for browser, server-only env for RSC), repository factories. Secrets never in client bundles (§13.5).

### App (`src/app`) — Next.js adapter + composition root
- Composition lives in `layout.tsx` + `providers.tsx` — see §4. Routes, guards, and Route Handlers in §4.4–§4.5.
- **Pages/Route Handlers** (one per aggregate): Server Components fetch via query handlers; Client Components dispatch commands via the mediator and subscribe to TanStack Query results. Body: authorize → validate → delegate → render/`NextResponse.json(...)`. No business logic, no repository/`fetch` access.
- AuthN/Z: session/JWT from the backend identity authority (cookies or bearer); roles (e.g. `ADMIN`/`USER`) enforced in middleware/guards + handler visibility rules. Secrets via env, never committed, never `NEXT_PUBLIC_` (§13.5).

## 4. Host & composition root — the `layout.tsx` / `providers.tsx` split

The `app/` package is the **composition root**: the only place that knows concrete
layers. Next.js boots via the App Router; `layout.tsx` has a strictly limited job,
plus per-package wiring. Mixing concerns (business logic in `layout.tsx`, `fetch` in components) is the most common way this blueprint erodes.

```mermaid
flowchart LR
    LAYOUT["layout.tsx<br/>HOW the tree starts"] -->|"render providers"| PROV["providers.tsx<br/>WHAT the app contains"]
    PROV -->|"per-package config"| MOD["domain / application / infrastructure configs"]
    LAYOUT -->|"next dev/build/start"| SERVER["Next.js server / static export"]
```

### 4.1 Root layout (`layout.tsx`) — process bootstrap ONLY

Responsibility: *how the tree starts*. It must stay tiny — no business logic, no data fetching beyond session shell, no repository calls.

| Concern | Reference implementation |
|---|---|
| Entry point | `export default function RootLayout({ children })` in `app/layout.tsx`; Server Component by default |
| Provider mounting | Render `<Providers>{children}</Providers>` — wiring only |
| Metadata/fonts | `metadata` export, `next/font` — presentation only |
| Error boundaries | `error.tsx` / `global-error.tsx` siblings — translation only (§7) |
| Coverage | Exclude from coverage — exercised by integration tests |

Rules:
- The layout references **only** providers, metadata, and global styles. If you need a repository or mediator dispatch here, you are in the wrong file.
- Keep `layout.tsx` a Server Component (no `"use client"`) so the whole tree does not become client-rendered.
- Do not read business configuration here beyond mounting providers.

### 4.2 Providers & registrars — registration ONLY (one per concern, in the owning package)

Responsibility: *what the app contains*. Each package registers its own pieces:

1. **Infrastructure package**: HTTP client factory, repository factories, outbox flusher (§10.2). Never constructed in components.
2. **Application package**: mediator instance, event bus, current-user adapter factory, domain-service wiring. Never registers routes.
3. **App package**: TanStack Query client, session provider, theme/design-system providers, middleware guards. Never constructs repositories in pages.

```tsx
// app/providers.tsx (sketch — wiring only, §4.1)
"use client";
export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const mediator = useMemo(() => createMediator(/* ports from infrastructure/config */), []);
  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        <MediatorContext.Provider value={mediator}>{children}</MediatorContext.Provider>
      </QueryClientProvider>
    </SessionProvider>
  );
}
```

Rules:
- Provider components must not contain business logic — only construction and context.
- Environment branching (`NEXT_PUBLIC_API_URL`, server-only env) belongs in `infrastructure/config.ts`, not scattered through components/handlers.
- Anything reusable across hosts (tests, Storybook) must be reachable without the layout: package configs + `Providers` in tests (§8).

### 4.3 Environment config & externalized settings

Next.js env vars: `NEXT_PUBLIC_*` are inlined into the client bundle (public values only — API base URL, feature flags); everything else is server-only (RSC/Route Handlers) and must never be imported into Client Components. Secrets never live in `.env` files committed to git (§13.5): datasource/JWT keys come from the hosting platform's env/secret store. The same build runs in every environment; only env differs. Node runtime version is pinned (`engines` + `.nvmrc`).

### 4.4 Pages, routing & Route Handlers (inbound adapter)

- One route group per bounded context + shared `error.tsx` for Problem mapping (§7).
- Server Components (`page.tsx` without `"use client"`) fetch via query handlers; Client Components (`"use client"` at the leaf) dispatch commands and hold interactive state (Zustand for client-only state, TanStack Query for server state — never duplicate server state into Zustand).
- Route Handlers (`app/api/**/route.ts`) are BFF/proxy adapters only: authorize → validate → delegate to a handler → `NextResponse.json(...)`. They are not a persistence layer.
- Returning aggregates directly to components/`NextResponse` is forbidden — responses are DTO types (§3).

**Routing rules**

| Concern | Rule |
|---|---|
| Organization | Route groups `(features)/` per bounded context; dynamic segments (`[id]`) map to aggregate ids; catch-all only at root |
| Guards | `middleware.ts` (edge) for auth/session redirects only — no data fetching, no business logic; fine-grained visibility stays in query handlers (§7) |
| Lazy loading | App Router code-splits per route automatically; heavy Client Components via `next/dynamic` (`ssr: false` only when truly client-only); never import server-only modules into Client Components |
| Parallel / intercepting routes | Use for modals/drawers over a list (`@modal` + `(.)` intercept) — the modal is a route, its data still flows through query handlers |
| Loading states | `loading.tsx` per segment (skeletons, §7); `Suspense` boundaries around slow RSC subtrees so the shell streams first (§4.6) |
| Not-found | `not-found.tsx` per segment + root catch-all; `notFound()` from handlers for missing aggregates — never render empty success states (§9.2) |
| Scroll restoration | App Router restores scroll on back/forward by default; set `scroll={false}` on `Link` only for intentional in-page anchors; scroll to top on route change for new navigations |
| Unsaved changes | Client-side guard in the form component (dirty check → confirm dialog); there is no router-level equivalent — never rely on `beforeunload` alone |
| URL as state | Filters, pagination, tabs, and selected ids that must be shareable/bookmarkable live in search params (typed via Zod, §7); ephemeral UI state stays in Zustand |
| Titles/metadata | Per-route `metadata` export (§4.6); root layout owns defaults only |
| Deep links | Every shareable view must render correctly from a cold load (SSR/RSC path, §4.6) — never depend on prior client navigation state |

### 4.5 Layer configuration summary (the actual registration code)

| Config | Package | Registers |
|---|---|---|
| HTTP client + repository factories (+ outbox) | Infrastructure | `fetch` wrapper, `{Aggregate}Repository` adapters, offline queue (§10.2) |
| Mediator + event bus + current-user factory | Application | Command/query dispatch, domain-event listeners, `CurrentUserPort` adapter wiring, domain-service instances |
| QueryClient + session + guards + error boundaries | App | TanStack Query, auth session, middleware, `error.tsx`/`global-error.tsx` |

### 4.6 Rendering modes, SSR & SEO

Rendering mode is chosen **per route**, not per app. Default to Server Components; add client interactivity at the leaves.

| Mode | Use when | Notes |
|---|---|---|
| Static (SSG) | Content changes rarely; public/marketing pages | Generated at build; CDN-served; revalidate on deploy |
| ISR | Content changes on a cadence; still cacheable | `export const revalidate = N`; on-demand via `revalidatePath`/`revalidateTag` after mutations |
| SSR (dynamic) | Per-user/per-request data (auth, personalized) | `cache: "no-store"` fetches or `connection()`; never cache private data |
| Streaming + Suspense | Slow subtrees on an otherwise fast page | Shell + skeletons stream first; slow RSC under `<Suspense>` (§4.4) |
| Client-only | Truly interactive islands (editors, canvases) | `"use client"` leaf + `next/dynamic`; never wrap whole pages |

Rules:
- **Data fetching lives in Server Components** (via query handlers, §3) or TanStack Query in Client Components — never `useEffect` fetching (§9.7). Pass DTOs down as props; aggregates never cross the server/client boundary.
- **Hydration discipline:** server-rendered markup must match the first client render. No `Date.now()`/`Math.random()`/locale-dependent formatting during render — inject via props or format with fixed locale/timezone (§8.1). Mismatches are bugs, not warnings to suppress.
- **Caching:** `fetch` cache + `unstable_cache` for shared reads; tag-based invalidation after mutations (`revalidateTag`); TanStack Query keys mirror server tags so client/server caches agree (§7).
- **SEO:** per-route `metadata` (title, description, Open Graph, Twitter cards, canonical), `sitemap.ts` + `robots.ts`, JSON-LD structured data for content pages. Public routes must be SSG/ISR — never client-only.
- **Images/fonts:** `next/image` (responsive `sizes`, blur placeholders) and `next/font` (self-hosted, `display: swap`) only; no raw `<img>`/external font links (§8.1 budgets).

## 5. Request lifecycle (trace one call end-to-end)

```mermaid
sequenceDiagram
    participant C as Component (App)
    participant S as Zod validation
    participant H as Mediator handler (Application)
    participant R as Repository port (Infrastructure)
    participant API as Backend API
    C->>S: dispatch(CreatePostCommand) (form submit)
    S->>S: Zod validation (invalid → inline errors, handler never runs)
    S->>H: handle(command)
    H->>H: factory-create aggregate (invariants enforced, §3.1)
    H->>R: save(aggregate)
    R->>API: POST /api/v1/posts (DTO + auth + correlation id)
    API-->>R: 201 / 400 / 409 Problem JSON
    R-->>H: saved aggregate or typed error
    H->>H: publish raised domain events (§10.1)
    H-->>C: Response DTO (query invalidation / optimistic confirm)
    C-->>C: render result / error boundary
```

Query path is identical minus writes: Server Component or TanStack Query → query handler → repository port → map → render. Reads never mutate domain state.

## 6. Recipe: add a new use case (copy this checklist)

For aggregate `X` and operation `DoX` (e.g. `PublishPost`):

1. **Domain** (only if new state/query needed): behavior/invariant on aggregate `X` or a value object (§3.1), method on `XRepository` port (port first), enum in `enums.ts` if needed. Never add React/Next/`fetch` types here.
2. **Command/Query**: immutable type `DoXCommand` / `DoXQuery` in `application/x/command.ts|query.ts`.
3. **Response**: DTO type `DoXResponse` in `application/x/response.ts` (never return the aggregate to UI).
4. **Validator**: Zod schema in `application/x/validator.ts` (skip only for parameterless queries).
5. **Mapper**: mapper functions in `application/x/mapper.ts` (Aggregate→Response). Aggregates are built via factories/behavior (§3.1), never mapped into existence.
6. **Handler**: application service in `application/x/handler.ts`; inject ports only; load-or-create aggregate → invoke behavior → save → publish domain events after save (§10.1).
7. **UI action**: thin Server/Client Component in `app/(features)/x/` — Server Component fetches via query handler; Client Component dispatches via mediator + TanStack Query mutation. No logic, no `fetch`. Add `loading.tsx`/`not-found.tsx` states and per-route `metadata` (§4.4, §4.6) when the route is new.
8. **Infrastructure**: implement new port method in `infrastructure/repositories.ts` (DTO mapping, value-object conversion); no schema migration (backend owns it).
9. **DI**: register new wiring in the owning package's config (§4.5); components/handlers are constructed in `providers.tsx`/registrars. Never register services in `layout.tsx` beyond provider mounting.
10. **Tests**: unit test aggregate (no mocks) + handler (mock ports, assert save/events) + validator tests; integration test via MSW + Testing Library if HTTP/UI behavior matters. Mirror `tests/unit/...` folders.

Worked example (generic): `CreatePost` = `application/post/command.ts` → `application/post/handler.ts` (factory-creates `Post` with `Slug.of(...)` + owner id from `CurrentUserPort`, resolves tags via domain service (§3.1), saves, publishes events) → Zod validation on the command → mapper Aggregate→Response → `posts` page/component dispatch.

## 7. Cross-cutting concerns

| Concern | Where | How |
|---|---|---|
| Validation | Zod schemas on commands | Validated in components/forms before dispatch; invalid → inline field errors, handler never runs |
| Expected errors | Typed errors (`EntityNotFoundError`, …) or your `Result<T, E>` | Handlers throw/return typed failures; error boundary maps to UI states |
| Domain invariant violations | Aggregates/value objects throw `DomainError` (§3.1) | Error boundary / form mapper shows 400-style message (409 for conflicts) — never a blank screen |
| Unexpected errors | `error.tsx` / `global-error.tsx` + Route Handler catch | Problem-JSON-style UI state; validation → field errors, auth → redirect to login |
| AuthN | `app/` session provider + middleware | Cookie/bearer session from the identity authority; tokens server-only where possible |
| AuthZ | Middleware/guards + query handlers | Route guards at edge; data visibility (own vs published vs all) in handlers |
| Current user | `CurrentUserPort` adapter (Application) | Session claims → `userId: string` + roles; Domain port exposes ids/roles only |
| Logging | `console` → structured logger / Sentry | Client error tracking + structured logs; log at dispatch edge + startup |
| API versioning/docs | Infrastructure DTOs + backend OpenAPI | URI versioning (`/api/v1/...`); typed DTOs mirror the backend contract |
| Config/secrets | Env (`NEXT_PUBLIC_*` public only) | Server-only secrets via hosting env/secret store (§13.5); never in client bundles |
| Server state | TanStack Query | Cache keys per query; mutations invalidate/refetch; optimistic updates roll back on error |
| Client state | Zustand (client-only UI state) | Ephemeral UI state only — never duplicate server state (§9) |
| Routing | App Router groups + `middleware.ts` | Guards at edge; lazy/dynamic imports; `loading.tsx`/`not-found.tsx`; scroll restoration (§4.4) |
| Rendering/SSR | Per-route mode (§4.6) | RSC default; SSG/ISR/SSR/streaming by freshness + SEO; hydration-safe rendering |
| SEO | `metadata` API + `sitemap.ts`/`robots.ts` | OG/Twitter/canonical/JSON-LD per route; public pages SSG/ISR |
| URL state | Search params (Zod-typed) | Shareable filters/pagination/tabs in the URL; ephemeral state in Zustand |
| Loading/empty states | `loading.tsx` + skeletons | Pending → skeleton; empty → explicit empty state; never blank success (§9.2) |
| Notifications | Toast service (App layer) | Handlers return typed results; App maps them to toasts — Domain/Application never touch UI |
| Styling | TailwindCSS v4 + tokens (§8.1) | Utility classes in components; tokens/dark mode in `globals.css`; no inline `style` for layout |
| Accessibility | WCAG 2.2 AA (§8.1) | Semantic HTML, focus management on route change, axe in CI |
| i18n | `next-intl` port (§8.1) | Locale routing + `Intl` formatting; RTL via logical CSS properties |
| Feature flags | Flag port (Application) | Server/client evaluation behind `FeatureFlagPort`; components never call SDKs directly |
| Analytics | Analytics port + consent (§8.1) | Product events behind a port; gated on consent; errors via Sentry (§13.6) |
| Env validation | Zod env schema (§8.1) | Fail fast at boot on missing/invalid env; `NEXT_PUBLIC_*` public only |
| Auth token refresh | Session provider + `fetch` wrapper | Silent renew/401-retry once with the refresh cookie; then redirect to login (§7) |
| Dates/times | `Intl` + explicit timezone (§8.1) | Store ISO UTC; format at render with the user's locale; never `Date.now()` in render (§4.6) |
| Browser support | `.browserslistrc` (§8.1) | Evergreen targets; polyfills only via `next` defaults — no legacy bundles |

## 8. Testing strategy

- **Unit** (`tests/unit/`): Vitest + Testing Library + plain asserts. Domain tests need no mocks (aggregates/value objects directly). Handler tests mock ports, assert results and interactions (save called, events published). Validator tests assert specific violations. Component tests render with mocked mediator/query client. No network, no Next.js server for pure unit tests.
- **Integration** (`tests/integration/`): MSW handlers mirror the real API contract (status codes, Problem JSON, pagination); Testing Library drives dispatch → HTTP → UI. Auth via test session fixtures (short-lived tokens minted in fixtures). Prefer one shared MSW server per suite over per-test servers.
- **E2E** (optional, Playwright): critical flows against a real backend stub or preview deploy; keep the suite small and flake-free.
- **CI**: `ci.yml` runs `pnpm lint && pnpm typecheck && pnpm test` (unit + integration) on the packages (keep Node version aligned with `package.json` `engines`); build via `pnpm build` → preview deploy (§13.8).

### 8.1 Tooling, styling & quality gates

Tooling is part of the architecture: it enforces §2 boundaries and §7 rules mechanically. Configure once at scaffold time; never hand-wave in reviews.

| Concern | Standard | Rules |
|---|---|---|
| Linting | ESLint flat config (`eslint.config.mjs`) | `next/core-web-vitals` + `typescript-eslint` strict; **boundary rules** (`eslint-plugin-boundaries` or import restrictions) forbid Domain → React/Next/`fetch`, Application → Infrastructure/`app/`, components → repositories/`fetch` (§2) |
| Formatting | Prettier (or Biome — pick one) | Single formatter for TS/TSX/CSS/JSON; `lint-staged` + husky on commit; no manual formatting debates |
| Typechecking | `tsc --noEmit` strict | `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`; path aliases mirror layers (`@domain/*`, …) |
| Styling | TailwindCSS v4 + PostCSS | `@import "tailwindcss"` in `globals.css`; design tokens as CSS variables (`--color-*`, `--font-*`); dark mode via `@custom-variant dark` + `class` on `<html>`; component variants via `cva`/`cn()` helpers in the design system — no ad-hoc inline styles, no CSS-in-JS runtime |
| Design system | `app/components/` (shared UI) | Dumb components only (props in, events out); Storybook for isolated development + visual regression (Chromatic/Percy optional) |
| Accessibility | WCAG 2.2 AA | Semantic landmarks/headings, visible focus, keyboard operability, `aria-*` only where native semantics fall short; `eslint-plugin-jsx-a11y` + axe (`@axe-core/playwright` or jest-axe) in CI; focus moves to `<main>` on route change |
| Env validation | Zod schema (`src/infrastructure/env.ts`) | Parse all env at boot; fail fast with named errors; server-only vars never imported by Client Components |
| Coverage gates | Vitest coverage thresholds | Domain/Application ≥ 80% lines (ratchet up); components via Testing Library; coverage runs in CI, never as a vanity metric |
| Bundle/perf budgets | `next build` output + Lighthouse CI | Route JS budgets in CI; `next/image`/`next/font` only (§4.6); virtualize lists > ~200 rows (`@tanstack/react-virtual`) |
| Browser support | `.browserslistrc` | Evergreen (last 2 versions); no IE11-era polyfills; feature-detect instead of UA sniffing |
| Dates/times | `Intl.DateTimeFormat`/`NumberFormat` | ISO-8601 UTC on the wire; format at render; inject `ClockPort` in Domain/Application (§3) |
| i18n (when needed) | `next-intl` behind an Application port | Locale-prefixed routing, message catalogs per locale, RTL via logical properties (`ms-`, `ps-`, `start/end`) |
| PWA (when needed) | Service worker + manifest | App-shell caching + offline queue (§10.2); install prompt UX is an App-layer concern |
| Feature flags (when needed) | `FeatureFlagPort` | Evaluate server-side (RSC/middleware) or via the session payload; components read resolved booleans only |
| Analytics (when needed) | `AnalyticsPort` + consent banner | Events behind the port; no analytics before consent; never send PII (§13.10) |
| OpenAPI codegen (when available) | `openapi-typescript` / Orval | Generate DTO types + client into `infrastructure/generated/`; hand-written mappers (§3) adapt them to Domain — generated code is never edited |
| Monorepo (when needed) | pnpm workspaces / Turborepo | One package per layer (`@project/domain`, …) so §2 boundaries are package-enforced; shared `contracts` only (§10.6) |
| Dependency hygiene | Dependabot/Renovate + `pnpm audit` | Weekly updates; audit failures block CI (§13.10) |

## 9. Known warts — do not copy blindly into new projects

1. **Legacy anemic models in older code**: pre-existing DTO-shaped classes with public setters used as domain objects. New aggregates follow §3.1 (rich model); refactor legacy models opportunistically when touched — do not add new anemic models.
2. **Inconsistent not-found handling**: `undefined`/`null` leaking to components vs typed errors. New code: typed errors (or `Result<T, E>`) mapped once in the error boundary — never empty bodies with a success state.
3. **Response DTOs flatten types**: dates/enums as `string` loses type safety. Prefer `Date`/enums in responses (serializers handle formatting).
4. **Soft-delete stamp, hard delete**: `deletedAt` set then row removed server-side. Pick one contract with the backend: real soft-delete (query filter) or hard delete.
5. **`CurrentUserPort` leaking session claims** into Domain. Prefer `userId: string` + `hasRole(...)` only.
6. **God `layout.tsx` / providers with business logic** — keep layout tiny, providers wiring-only (§4).
7. **`fetch` in components / `useEffect` data fetching** — route all reads/writes through query handlers + TanStack Query; `useEffect` only for true side effects.
8. **Permissive CORS / token-in-localStorage shortcuts in dev** — tighten for production; httpOnly cookies preferred; secrets via env/secret store only.
9. **Duplicated related-aggregate resolution** across handlers — extract a domain service (§3.1) when adding a third caller.
10. **No pagination** on list views (use cursor/offset params + paged responses), **missing timeouts** on outbound calls — set them everywhere in new code (`AbortSignal.timeout` in `http-client.ts`). Server state duplicated into Zustand — keep server state in TanStack Query only.
11. **Client Components by default / hydration mismatches** — `"use client"` at the page root, `Date.now()` in render, locale-dependent formatting on the server. Keep RSC default, push `"use client"` to leaves, inject clocks/locales (§4.6).
12. **Unvalidated env / secrets in client bundles** — `NEXT_PUBLIC_` on a secret, or env read ad-hoc in components. Validate once with Zod at boot (§8.1); server-only vars stay server-only.
13. **No loading/empty/not-found states** — blank screens while pending, empty success for missing data. `loading.tsx` skeletons, explicit empty states, `notFound()` (§4.4, §7).

## 10. Event-driven & distributed options — offline queue, saga, event sourcing, micro-frontends

The base blueprint (§0–§9) is a synchronous CQRS core over HTTP. This section contains
**everything needed to implement** domain events/EDA, the outbox-style offline queue,
saga/process-manager, event sourcing, and micro-frontends — first-class options of
the same layering, available from the start. Offer them to the developer with
their trade-offs; implement the ones they select. Each subsection is
self-contained: when to choose it, folder placement, schema, code sketch,
wiring, failure handling, and tests.

**Adoption order (each step builds on the previous):**
domain events (§10.1) → offline queue + flusher (§10.2) → consumers/EDA (§10.3) →
saga/process-manager (§10.4) → event sourcing (§10.5, only if justified) →
micro-frontends (§10.6). §10.7 is the combined target shape + checklist.

**Which option when (offer these choices to the developer):**

| Need | Offer | Skip when |
|---|---|---|
| Same-app side effects after save (audit, cache invalidation) | §10.1 domain events | — (cheap, always available) |
| Mutations must survive offline/reload and sync reliably | §10.2 offline queue + §10.3 consumers | Always-online app, no offline requirement |
| Multi-step workflow with waits/retries/compensation | §10.4 saga (orchestrated) or choreography | Single dispatch suffices |
| Audit trail, replay, temporal queries, rebuildable read models | §10.5 event sourcing | "Notify others" only — §10.1–§10.3 cover it |
| Independent deploy/scale/team per bounded context | §10.6 micro-frontends | One team/deployable is enough |

Shared invariants for everything below:
- The mediator dispatch remains the single transactional boundary. Queued mutations and saga state changes join that dispatch; (in-process) domain-event dispatch happens strictly after save (§10.1) — never fire-and-forget HTTP inside the transaction.
- Delivery is **at-least-once** end-to-end. Every consumer/handler must be **idempotent** (dedupe by `eventId`/`mutationId`); every flusher must tolerate duplicates.
- Events are **immutable contracts**: version them (`eventType` + `schemaVersion`), never rename/repurpose fields; add new fields as optional, bump version to change meaning.
- Correlation flows everywhere: `correlationId` (one business operation) + `causationId` (the event/command that caused this one) on every message.

### 10.1 Domain events (in-process) — the prerequisite for everything else

**Trigger:** side effects within the same app (audit, cache invalidation, read-model updates, notifications) that must run after a successful save.

**Placement:** event types in Domain (`domain/event/`); dispatch in Application via a simple event bus (list of handlers you own — Next.js has no built-in mediator); zero new infrastructure.

```typescript
// domain/event/post-events.ts
export class PostPublished {
  constructor(
    readonly postId: string,
    readonly authorId: string,
    readonly datePublish: Date,
    readonly eventId: string = crypto.randomUUID(),
    readonly occurredAt: Date = new Date(),
    readonly correlationId: string = crypto.randomUUID(),
  ) {}
}

// domain/aggregate/base.ts — collects events until dispatched
export abstract class AggregateRoot {
  #domainEvents: unknown[] = [];
  get domainEvents(): readonly unknown[] { return [...this.#domainEvents]; }
  protected registerEvent(event: unknown): void { this.#domainEvents.push(event); }
  clearDomainEvents(): void { this.#domainEvents = []; }
}

// application/post/handler.ts (sketch)
async publish(cmd: PublishPostCommand): Promise<PublishPostResponse> {
  const post = await this.posts.get(cmd.id);
  if (!post) throw new EntityNotFoundError(`Post ${cmd.id} not found.`);
  post.publish(new Date()); // aggregate raises PostPublished internally
  await this.posts.save(post);
  for (const event of post.domainEvents) await this.bus.publish(event); // after save
  post.clearDomainEvents();
  return this.mapper.toResponse(post);
}
```

Rules:
- **Dispatch after save, never before.** If dispatch must be atomic with the write, you need the offline queue (§10.2) — in-process publish is best-effort.
- Listeners live in Application (`application/post/listener.ts`), are idempotent + fast (same dispatch). Slow/failable work belongs behind the offline queue (§10.2–§10.3) or a background sync.
- Aggregates raise events from behavior methods (`publish()`, `rename()`), not from setters — aggregates expose behavior only (§3.1).
- A failing listener must not fail the already-saved request: log + swallow (or record for retry), never roll back the UI state.

**Tests:** unit-test that the handler raises the expected event and listeners run after save; integration-test the observable side effect (e.g. audit entry written).

### 10.2 Transactional outbox (offline queue) + flusher

**Trigger:** mutations must survive offline/reload and sync reliably (mobile/PWA, field work), where "UI updated but request lost" is unacceptable.

**Packages:** persistence — IndexedDB (via `idb`) or `localStorage` for small queues; TanStack Query mutations with `networkMode: 'always'` + persisted cache, or a hand-rolled queue. No broker on the client.

**Schema** (IndexedDB store owned by the app; written in the same dispatch as the optimistic update):

```typescript
interface OutboxMessage {
  id: string;              // == eventId/mutationId, dedupe key downstream
  aggregateType: string;   // e.g. 'Post'
  aggregateId: string;
  eventType: string;       // e.g. 'PostPublished'
  schemaVersion: number;   // default 1
  payload: unknown;        // serialized integration event (contract, §10.3)
  correlationId: string;
  causationId: string | null;
  occurredAt: string;      // ISO timestamp
  processedAt: string | null; // null = pending
  attempts: number;
  lastError: string | null;
}
```

**Placement & code sketch:**

```
src/domain/port/            OutboxWriter port (Application depends on this, never on IndexedDB)
src/infrastructure/dto.ts   integration-event contracts (§10.3) — payload types
src/infrastructure/outbox.ts  IndexedDB queue + flusher
src/app/providers.tsx       start flusher on mount/online (§4: wiring only)
```

```typescript
// domain/port/ports.ts — port (Application depends on this, never on IndexedDB)
export interface OutboxWriter {
  enqueue(event: IntegrationEvent, aggregateId: string): Promise<void>;
}

// infrastructure/outbox.ts — writes in the SAME dispatch as the optimistic update
export class OutboxRepository implements OutboxWriter {
  async enqueue(event: IntegrationEvent, aggregateId: string): Promise<void> {
    await db.outbox.add(OutboxMessage.fromEvent(event, aggregateId));
  }
}

// application handler — enqueue BEFORE save so both land atomically (client-side):
await this.posts.save(post);
await this.outbox.enqueue(new PostPublishedIntegrationEvent(...), post.id);

// infrastructure/outbox.ts — flusher: own loop, runs outside dispatches
async function flushPending(): Promise<void> {
  for (const msg of await db.outbox.where("processedAt").equals(null as never).toArray()) {
    try {
      await httpClient.post(msg.endpoint, msg.payload, { headers: { "Idempotency-Key": msg.id } });
      await db.outbox.update(msg.id, { processedAt: new Date().toISOString() });
    } catch (ex) {
      await db.outbox.update(msg.id, { attempts: msg.attempts + 1, lastError: String(ex) }); // backoff
    }
  }
}
```

Rules:
- The flusher runs **outside** dispatches (on `online` events, on mount, on a timer), claiming pending rows one at a time. Publish-then-mark-processed gives at-least-once: a crash between the two re-sends — the backend dedupes by `Idempotency-Key` (§10.3). Never mark before send.
- Cap `attempts`; after N failures move to a dead-letter state and surface it in the UI — do not retry forever.
- Payload is the **integration-event contract** (§10.3), not the domain event and not the aggregate. Serialize explicitly; never serialize aggregates.
- Start the flusher in `providers.tsx` (§4.5) as a background loop; the queue itself lives in Infrastructure and depends only on Domain ports + the HTTP client.

**Tests:** MSW integration: dispatch offline → queue row written → go online → flusher sends → backend effect once (dedupe). Failure test: kill the flusher mid-batch, assert re-delivery + dedupe. Unit-test `enqueue` mapping.

### 10.3 Integration events & consumers (event-driven architecture)

**Trigger:** the app reacts to backend facts asynchronously (WebSocket/SSE push, polling, other micro-frontends) — the EDA half of §10.2.

**Contract rules** (events live in a shared contracts module — `infrastructure/dto.ts` or a `@{project}/contracts` package shared with the backend; never reference another micro-frontend's Domain/Application):

```typescript
// infrastructure/dto.ts (or contracts package)
export interface PostPublishedIntegrationEvent {
  eventId: string;
  correlationId: string;
  causationId: string | null;
  occurredAt: string; // ISO
  schemaVersion: number;
  postId: string;
  authorId: string;
  datePublish: string; // ISO
}
```

- Past-tense names (`PostPublished`, `TagCreated`), immutable, versioned (`schemaVersion` number; additive optional fields only within a version).
- Carry ids + facts consumers need; never carry behavior, never leak internal entity shapes. Consumers must tolerate unknown fields and missing optional ones.

**Consumer sketch** (WebSocket shown; SSE/polling = same shape):

```typescript
// application/post/consumer.ts
function onPostPublished(event: PostPublishedIntegrationEvent): void {
  if (processedStore.alreadyProcessed(event.eventId)) return; // dedupe
  queryClient.setQueryData(["post", event.postId], (old) => applyEffect(old, event));
  processedStore.markProcessed(event.eventId);
}
```

**Dedupe store** (per consuming app, in memory or IndexedDB):

```typescript
interface ProcessedMessage { eventId: string; processedAt: string; consumer: string; }
```

Rules:
- Consumer effect + dedupe marker commit together — that is what makes at-least-once delivery effectively-once.
- Consumers are idempotent even beyond dedupe (upserts, natural-key checks): redelivery after dedupe-row loss must still be safe.
- Ordering: assume **no global order**; design effects to be order-tolerant or sequence per aggregate (`aggregateId` + monotonic `sequence`/version check).
- Poison messages: bounded retries with backoff → dead-letter state + user-visible error; never infinite redelivery. Log `eventId`/`correlationId` on every consume.
- In-process events (§10.1) stay for same-app reactions; integration events (§10.3) are only for cross-boundary facts. Do not publish domain events directly to the socket.

**Tests:** consumer unit tests (duplicate delivery = no-op; out-of-order safe); MSW/WebSocket integration test (publish → consume → assert effect once); contract tests pinning serialized payload shape per `schemaVersion`.

### 10.4 Saga / process manager

**Trigger:** a business workflow spans aggregates/steps with multiple steps, waiting states, timeouts, or compensations (e.g. publish → notify → index → archive wizard). Two styles — pick per workflow:

| Style | Owner | Use when |
|---|---|---|
| **Orchestration (process manager)** | One module owns saga state, sends commands, reacts to replies/events, enforces timeouts | Workflow needs a clear owner, visibility, and compensation sequencing |
| **Choreography** | Each step reacts to events (§10.3), no central state | Simple linear flows, few participants, no compensation complexity |

**Orchestrated process-manager sketch** (hand-rolled state machine over your mediator + a saga store):

```
src/application/post/saga.ts           process manager (state machine)
src/application/post/saga-data.ts      persisted state (IndexedDB/localStorage)
src/infrastructure/repositories.ts     SagaRepository adapter
```

```typescript
// application/post/saga.ts (sketch)
interface PublishPostSagaData {
  correlationId: string; // == postId (natural correlation)
  currentState: "STARTED" | "AWAITING_INDEXING" | "COMPLETED" | "FAULTED";
  postId: string;
  retryCount: number;
  deadline: string | null; // ISO
  version: number;         // optimistic concurrency
}

class PublishPostSaga {
  async onPublishRequested(event: PublishRequested): Promise<void> {
    const saga = await this.repo.getOrCreate(event.postId);
    if (saga.currentState === "STARTED") {
      saga.awaitingIndexing();
      await this.mediator.dispatch(new IndexPostCommand(saga.postId)); // via offline queue (§10.2)
    }
    await this.repo.save(saga); // + outbox in same dispatch
  }
  onPostIndexed(event: PostIndexed): void { /* AWAITING_INDEXING -> COMPLETED */ }
  onIndexingFailed(event: IndexingFailed): void { /* retry < 3 ? resend : faulted + compensate */ }
  enforceTimeouts(): void { /* sweep: deadline passed -> Faulted + compensate */ }
}
```

Rules:
- **Saga state is persisted** in the app's store (IndexedDB/localStorage), updated in the same dispatch as any queued command it emits. Saga handlers are idempotent (duplicate events = no-op transitions) and concurrency-safe (optimistic `version`; retry on conflict).
- **Commands, not events, between saga steps** (`IndexPostCommand`); **events** report facts back (`PostIndexed`). Compensations are explicit reverse commands (`UnindexPost`) — design them before the happy path.
- **Timeouts are first-class**: store `deadline`, schedule a timeout check (timer sweep or delayed queue), transition to `Faulted` + compensate on expiry.
- Choreography alternative: no saga class — each step is a §10.3 consumer reacting to the previous event and publishing the next. Acceptable only while the flow stays linear and compensation-free; migrate to orchestration when it grows.
- Never hold a dispatch open across saga steps; each step is its own dispatch.

**Tests:** state-machine unit tests (every `(state,event)` pair incl. duplicates and timeouts); MSW integration test driving the full flow with a fake participant; compensation test (failure at step N undoes steps < N).

### 10.5 Event sourcing

**Trigger (only):** audit/replay/projection-rebuild is a core requirement (regulatory audit, temporal queries, rebuilding read models). Highest cost in this section — schema/versioning discipline is forever. If you only need "notify others" or "audit log", use §10.1–§10.3 instead.

**What changes:** the event log becomes the client source of truth; aggregates are rehydrated by replaying their events; current-state views become **projections** (read models) built by event handlers. CQRS read/write split (§0) becomes mandatory.

**Schema** (client event store — IndexedDB, append-only; or server-backed event API):

```typescript
interface StoredEvent {
  streamId: string;      // aggregate id
  streamType: string;    // e.g. 'Post'
  version: number;       // per-stream sequence, optimistic concurrency
  eventType: string;     // e.g. 'PostPublished'
  schemaVersion: number; // default 1
  payload: unknown;
  metadata: Record<string, unknown>; // correlation/causation/user
  createdAt: string;     // ISO
}
```

**Placement & code sketch:**

```
src/domain/event/                      domain events (now the persisted truth)
src/domain/port/ports.ts               EventStore interface: append / load / readAll
src/infrastructure/event-store.ts      IndexedDB EventStore adapter + record mapping
src/application/projection/            read-model builders (event → query views)
src/application/post/handler.ts        load aggregate → apply → append (expected version)
```

```typescript
// domain/port/ports.ts
export interface EventStore {
  append(streamId: string, streamType: string, expectedVersion: number, events: unknown[]): Promise<void>;
  load(streamId: string): Promise<unknown[]>;
  readAll(fromVersion: number): Promise<unknown[]>; // projections/replay
}

// domain/aggregate/post.ts — event-sourced aggregate (sketch)
export class Post extends AggregateRoot {
  publish(when: Date): void { this.apply(new PostPublished(this.id, this.authorId, when)); }
  private apply(event: unknown): void {
    if (event instanceof PostPublished) this.#status = PostStatus.Published;
    this.version++;
    this.registerEvent(event);
  }
  private when(event: unknown): void { this.apply(event); } // private: only rehydrate replays
  static rehydrate(history: unknown[]): Post {
    const post = new Post();
    for (const event of history) post.when(event);
    post.clearDomainEvents();
    return post;
  }
}

// application handler — optimistic concurrency via expectedVersion:
const post = Post.rehydrate(await this.events.load(postId));
post.publish(new Date());
await this.events.append(postId, "Post", post.version - post.domainEvents.length, post.domainEvents);
// raises on concurrent write → map to 409-style conflict UI
```

Rules:
- **Append is atomic + concurrency-checked**: `(streamId, version)` unique key + expected-version check; conflicts surface as a conflict state, never silent overwrite.
- **Upcasting, not rewriting**: old payloads stay; readers upcast `schemaVersion N → N+1` on load. Never edit stored events.
- **Snapshots** when streams grow long: persist aggregate state at version V, replay only `> V`. Snapshot is a cache — events remain truth.

- **Projections are disposable**: query handlers read projection views (§3 repositories now read projections, not aggregates); rebuild = replay `readAll(0)` into fresh views. Projection handlers are §10.3-style idempotent consumers of the store's own events (checkpoint per projection).
- Publishing integration events from an event-sourced aggregate still goes through the offline queue (§10.2): append events + outbox row in one dispatch, flusher sends after.
- Migration path from §3 state: dual-write period (save state + append events), backfill events from current rows, cut reads to projections, then drop state tables.

**Tests:** aggregate replay tests (given history → expected state); concurrency test (two writers, one wins, other gets conflict); projection rebuild test (delete projection views → replay → identical query results); upcaster tests per version.

### 10.6 Micro-frontends

**Trigger:** independent deploy/scale/team ownership per bounded context — not "the monolith feels big". Splitting is an organizational decision with a distributed-systems price; the layering (§2–§4) is reused unchanged per shell/remote.

**Split rules:**
- **Seam = bounded context / aggregate cluster**, never technical layers. Natural seams: content (`Post`/`Tag`) vs Identity (already external via session); `Post` and `Tag` usually stay together (same context).
- **No shared mutable state**: no shared Zustand store, no shared TanStack Query cache across remotes. Cross-boundary reads go through versioned APIs or locally-replicated projections fed by §10.3 events.
- **Integration only via §10.2/§10.3** (offline queue + integration events) for facts, synchronous APIs only for queries that need immediate answers (with timeouts and a fallback). Never distributed transactions.
- **Each micro-frontend is a full §2 solution**: own domain/application/infrastructure/app/tests, own `package.json`, own CI/CD, own error boundaries (§4.2). Shared code limited to a small `contracts` package (§10.3) + design system — never share Domain/Application.
- **Auth stays token-based**: remotes validate the shell session/JWT; no remote calls another to "check the token". Propagate `correlationId` in headers/messages across every hop.
- **Strangler migration**: extract one context at a time behind the shell/router facade; dual-publish events during cutover; keep the monolith's handlers as consumers of the extracted remote's events until reads/writes fully move.

**Per-remote target shape** (identical to §2, plus messaging):

```
{remote}-domain/          aggregates, domain events (§10.1), ports
{remote}-application/     CQRS handlers, projections (§10.5), sagas (§10.4), consumers (§10.3)
{remote}-infrastructure/  HTTP adapter, offline queue (§10.2), event store (§10.5), saga store (§10.4)
{remote}-app/             layout/providers (§4), flusher + consumers, thin pages (§4.4)
{remote}-contracts/       integration events only (§10.3) — omit while single-app
tests/                    unit + MSW integration (§8)
```

**Infrastructure:** see §13 (frontend deployment notes) — hosting, CDN, preview deploys. Module Federation (Next.js multi-zone or `@module-federation/nextjs`) per remote; docker-compose per remote for local dev; compose the full system only at the repo/system level (§13.9).

**Tests:** per-remote suites as in §8/§10.1–§10.5, plus consumer-driven contract tests between publisher and consumer remotes (payload shape per `schemaVersion`).

### 10.7 Combined target shape & adoption checklist

```
App/
  domain/         aggregates + behavior, domain events (§10.1), ports (EventStore §10.5)
  application/    commands/queries + handlers, projections (§10.5), process managers (§10.4),
                  event consumers (§10.3), OutboxWriter port (§10.2)
  infrastructure/ HTTP adapter, offline queue + flusher (§10.2), event store (§10.5), saga store (§10.4),
                  processed-messages dedupe (§10.3)
  app/            layout/providers (§4), flusher + consumers, thin pages (§4.4)
  contracts/      integration events only (§10.3) — omit while single-app
  tests/          unit + MSW integration: HTTP contract always (§8)
```

Adoption checklist (in order; stop at the step your need actually requires):
- [ ] §10.1 Domain events raised by aggregates, published after save, listeners idempotent.
- [ ] §10.2 Offline queue (IndexedDB) + writer port + flusher + `Idempotency-Key`; aggregate+queue atomic per dispatch.
- [ ] §10.3 Versioned integration-event contracts; consumers dedupe via `processed_messages` in the same dispatch as their effect.
- [ ] §10.4 Saga/process-manager (or choreography) with persisted state, compensations, timeouts, idempotent transitions.
- [ ] §10.5 Event store + rehydration + projections + snapshots + upcasters — only with a replay/audit requirement.
- [ ] §10.6 Micro-frontend split per bounded context: no shared mutable state, Contracts package, session-only auth coupling, strangler migration.
- [ ] Every hop propagates `correlationId`/`causationId`; every consumer tolerates duplicates and out-of-order delivery; dead-letter + user-visible error on poison messages.

## 11. Tech stack (reference versions)

- Runtime: Node 22+, Next.js 15+ (App Router), React 19, TypeScript 5.x strict.
- CQRS/events: hand-rolled mediator + event bus (or your mediator), Zod validation, DTO types.
- Server state: TanStack Query; client-only state: Zustand; forms: React Hook Form + Zod resolver.
- HTTP: `fetch` wrapper (auth, timeout, correlation id), MSW for tests; backend API versioned (`/api/v1/...`).
- Auth: session/JWT from the identity authority (httpOnly cookie preferred), roles such as `ADMIN`/`USER`.
- Tests: Vitest, Testing Library, MSW, Playwright (E2E, optional).
- Tooling: ESLint flat config + boundary rules, Prettier/Biome, `tsc` strict, TailwindCSS v4 + PostCSS, `eslint-plugin-jsx-a11y` + axe, Lighthouse CI (§8.1).
- Optional (§8.1): `next-intl` · PWA/service worker · feature-flag + analytics ports · `openapi-typescript`/Orval codegen · pnpm workspaces/Turborepo · Storybook.
- Delivery: `pnpm build` → static/SSR bundle (per-route SSG/ISR/SSR, §4.6) → preview deploy → promote (§13.8); Docker image (node:22-alpine, standalone output) when self-hosting.
- Optional (§10): `idb` (IndexedDB) · WebSocket/SSE client · Module Federation / multi-zone.
- Platform (§13): hosting (Vercel/CDN or Node container) · OpenTelemetry browser + Sentry · GitHub Actions → preview → production.

## 12. Agent checklist (apply on every task in projects using this blueprint)

- [ ] Respect dependency direction (§2); Domain stays dependency-free (no React/Next/`fetch`).
- [ ] Keep the host split (§4): layout = bootstrap only, providers/registrars = wiring only, never register layer services inline in components.
- [ ] New use case follows the §6 slice recipe; component stays thin; handler ends writes with save.
- [ ] New errors are typed errors (or `Result<T, E>`) mapped once in error boundaries — never empty success states, never blank screens for expected failures.
- [ ] Validation via Zod + custom refinements; unexpected exceptions only via error boundaries → user-facing state.
- [ ] Reads: TanStack Query / Server Components everywhere; writes stamp audit fields via aggregates/repositories.
- [ ] Secrets from env only (`NEXT_PUBLIC_*` public only); no keys in client bundles.
- [ ] Tests: unit for domain/handler logic; MSW integration for HTTP+UI paths; shared-server pattern.
- [ ] Tooling gates (§8.1): ESLint boundary rules + Prettier/Biome + typecheck + coverage thresholds + axe/Lighthouse budgets pass in CI.
- [ ] Routing (§4.4): guards in middleware, lazy/dynamic imports, `loading.tsx`/`not-found.tsx`, scroll restoration, dirty-form guard, URL-state rules.
- [ ] Rendering/SEO (§4.6): per-route mode chosen, hydration-safe, `metadata`/sitemap/robots for public routes, `next/image`/`next/font` only.
- [ ] Styling/a11y (§8.1): Tailwind tokens + dark mode, WCAG 2.2 AA, focus management, virtualized long lists.
- [ ] Env validated with Zod at boot; `NEXT_PUBLIC_*` public only; token refresh handled once in the `fetch` wrapper (§7).
- [ ] Offer the §10 options (domain events, offline queue, EDA consumers, saga, event sourcing, micro-frontends) with trade-offs and implement the developer's selection in the §10.7 adoption order; keep the dispatch as the boundary (queue/saga rows join it, HTTP publishing never does).
- [ ] For multi-remote systems, apply §13: every remote independently deployable with error boundaries, session-only auth, contracts package, telemetry wired, preview deploys with rollback.

## 13. System & Infrastructure Blueprint — frontend deployment notes

§0–§12 define how one app is built. This section defines how a **complete frontend system** is run: hosting topology, deployment, API consumption, data/storage operations, secrets, observability, CI/CD, resilience, and local development. It applies when the developer selects the micro-frontends option (§10.6); a single-app deployment uses only §13.8 (CI/CD) and §13.9 (local dev) subsets.

**Reference topology**

```mermaid
flowchart TD
    CLIENT["Browsers / clients"] --> CDN["CDN / hosting edge<br/>TLS · static assets · SSR cache"]
    CDN --> APP1["App A<br/>Next.js · RSC + Client Components"]
    CDN --> APP2["App B (remote)<br/>Next.js · Module Federation"]
    APP1 --> GW["Backend API<br/>versioned HTTP (§13.3)"]
    APP2 --> GW
    APP1 -.-> IDP["External identity provider<br/>session/JWT issuer (validated server-side, §3)"]
    APP2 -.-> IDP
    OBS["Observability<br/>OTel browser → traces · web-vitals · Sentry"] -.-> APP1
    OBS -.-> APP2
```

System invariants:
- **No remote reaches another remote's store, cache, or internal state.** Cross-boundary facts flow only via §10.2/§10.3 (queue/events) or versioned synchronous APIs.
- **Every remote is independently deployable** (§13.2): own build, own bundle, own error boundaries (§4.2).
- **Configuration is environment-injected, secrets are never in client bundles** (§13.5); the same build runs in every environment (12-factor).
- **Every hop is observable**: `correlationId` (§10) propagates dispatch → HTTP → backend → logs/traces (§13.6).

### 13.1 Repository & environment layout

```
system-root/
├── apps/
│   ├── app-a/            # full §2 solution (domain/application/infrastructure/app/tests/contracts)
│   └── app-b/            # ...
├── infra/
│   └── README.md         # hosting notes (§13.7)
├── .github/workflows/    # per-app CI + system CD (§13.8)
└── docker-compose.yml    # §13.9 — full local system (backend stub/MSW)
```

Environments: `preview` → `staging` → `production`, promoted by build artifact (§13.8), never by rebuilding. Each environment gets its own API base URL and session domain — no shared mutable state between envs.

### 13.2 Hosting / deployment (per app)

Package with the platform's Next.js support (Vercel) or a standalone Node container (`output: "standalone"`, `node:22-alpine`). Required per app:

| Concern | Rules |
|---|---|
| Build | `pnpm build` in CI; immutable artifact promoted preview → staging → prod (§13.8) |
| Runtime | Node 22+; per-route SSG/ISR/SSR/streaming (§4.6); image optimization via `next/image`, fonts via `next/font` |
| Health | Hosting health check on `/` (or a dedicated `app/api/health/route.ts` returning 200) |
| Caching | CDN cache headers for static assets; `Cache-Control` + revalidation tags for RSC payloads |
| Remotes | Module Federation remotes versioned independently; shell pins remote versions (§10.6) |

Graceful shutdown: the platform drains in-flight requests on deploy; the offline flusher (§10.2) pauses and resumes on the new build — queued mutations persist in IndexedDB across deploys.

### 13.3 API consumption

Call versioned APIs (`/api/v1/...`) with auth + `correlationId` headers; tolerate 401/403/429 with typed errors (§7); never assume API internals beyond the contract. CORS is configured once at the API edge — the frontend never works around it with permissive proxies beyond a dev-only `rewrites` entry.

### 13.4 Data & object-storage operations (frontend slice)

**Client-owned state:** TanStack Query cache (ephemeral), Zustand client state (ephemeral), and optionally the IndexedDB offline queue/event store (§10.2/§10.5). Server state lives behind the backend API (§3 Infrastructure).

**Object storage (S3-compatible, via backend):** files are uploaded/downloaded through backend-issued presigned URLs.
- **Port + adapter:** Domain defines `FileStoragePort` (put/get/delete/presign); Infrastructure implements it over the backend API (which mints presigned URLs). Application never references S3 directly.
- **Bucket per service**; the frontend stores only metadata (key, content-type, owner) returned by the API.
- **Access pattern:** request a presigned URL from the owning service (short expiry) → upload/download bytes directly → confirm completion via the API. Bytes never proxy through Next.js Route Handlers. Validate content-type/size client-side before upload and server-side on completion.

### 13.5 Configuration & secrets

- **Non-secret config:** `NEXT_PUBLIC_API_URL`, feature flags — inlined at build time; changing them requires a rebuild (or runtime config via a server-fetched `/config.json` for self-hosted builds).
- **Secrets:** hosting platform env/secret store (Vercel env, cloud secret manager). Server-only secrets (backend API keys for RSC) live ONLY there and are imported only by Server Components/Route Handlers — never `NEXT_PUBLIC_`, never in client bundles. Session signing keys belong to the identity authority.
- **Never** commit secrets, sample keys in dev settings (§9.8), or bake them into images. CI scans for accidental secrets (gitleaks/trufflehog) on every PR.

### 13.6 Observability (traces, metrics, logs, SLOs)

- **Tracing:** OpenTelemetry browser SDK (`@opentelemetry/auto-instrumentations-web`) + Next.js server instrumentation; export to an OTel Collector → Tempo/Jaeger (traces) — `correlationId` (§10) is the trace context carrier across dispatch, HTTP headers, and backend calls.
- **Metrics:** web-vitals (LCP/INP/CLS) + custom client metrics (dispatch latency, queue depth §10.2, consumer lag §10.3); dashboards per app (golden signals + Core Web Vitals).
- **Logs:** structured client logs → Sentry/Logflare/CloudWatch; every log line carries `correlationId`, app, version; no PII/secrets in logs.
- **SLOs & alerts:** per-app availability/latency + Core Web Vitals SLOs with error-budget alerts; alerts on JS error spikes, queue-age breach, hydration failures. Runbooks linked from every alert. Health endpoint (§13.2) feeds uptime checks.

### 13.7 Hosting configuration

The frontend repo owns: `next.config.ts`, env var declarations (`.env.example` with public names only), and the CI workflow (§13.8). Hosting settings (Vercel project settings, DNS, CDN, WAF) are declared alongside the app config; self-hosted deployments use the standalone Node container (§13.2).

### 13.8 CI/CD & release strategy

Per-app pipeline (GitHub Actions or equivalent), triggered on merge to main:
1. **CI:** `pnpm lint && pnpm typecheck && pnpm test` (unit + MSW integration + contract tests) → `pnpm build` → bundle scan (size budget, `next build` output) → preview deploy (per-PR URL).
2. **CD:** promote the SAME build artifact preview → staging → production (Vercel promotion or container tag); production requires manual approval (or progressive delivery with metric gates from §13.6, automatic rollback on SLO burn).
3. **Rollback:** redeploy the previous artifact (declarative hosting config — rollback = previous build); IndexedDB queues (§10.2) survive deploys, so no data migration is needed client-side.

Preview environments (per-PR URLs with ephemeral backend stub) are recommended for apps with heavy integration surfaces.

### 13.9 Local development (full system)

`docker-compose.yml` at the system root (§13.1) runs: each app (built from its Dockerfile, or `pnpm dev` natively), the backend stub or MSW-backed mock API, and optionally the identity provider stub. Per-app compose files may exist for isolated work; the root compose is the source of truth for "run the whole system". MSW (§8) remains the test-time equivalent — same contract, no compose needed in CI.

### 13.10 Resilience & security baseline (all apps)

- **Resilience:** timeouts on every outbound call (`AbortSignal.timeout`); bounded retries with jittered backoff for idempotent reads/queued mutations (never retry non-idempotent writes without §10.3 dedupe/`Idempotency-Key`); the client surfaces 503s as typed errors with retry affordances; bulkheads (separate query/mutation paths, separate flusher loop §10.2).
- **Security:** TLS everywhere (hosting edge terminates external); Content-Security-Policy + security headers in `next.config.ts`; httpOnly session cookies (never tokens in `localStorage`); least-privilege env vars per app; dependency scanning (Dependabot/Renovate) + `pnpm audit`; audit logging of authZ denials client-side.
- **Data protection:** no PII/secrets in logs or IndexedDB queues beyond the mutation payload itself; retention/GDPR deletion flows run through the API (client clears caches/queues on logout §10.2).

### 13.11 System checklist (multi-remote projects)

- [ ] Topology (§13.1): apps/remotes, API base URLs, session domains — no shared mutable state across remotes.
- [ ] Hosting (§13.2): build artifact, Node runtime, health check, CDN caching, remote version pinning per app.
- [ ] API consumption (§13.3): versioned APIs called with auth + `correlationId`; 401/403/429 handled as typed errors.
- [ ] Data ops (§13.4): presigned-URL uploads via `FileStoragePort`; IndexedDB queue/event store lifecycle (§10.2/§10.5).
- [ ] Secrets (§13.5): hosting secret store → server-only env; `NEXT_PUBLIC_*` public only; nothing sensitive in git/bundles; rotation windows defined.
- [ ] Observability (§13.6): OTel traces, web-vitals, structured logs end-to-end, dashboards, SLO alerts with runbooks.
- [ ] Hosting config (§13.7): `next.config.ts` + env declarations + CI workflow in the frontend repo.
- [ ] CI/CD (§13.8): lint/typecheck/test/build, preview deploy, promote same artifact, rollback rehearsed.
- [ ] Local dev (§13.9): root compose runs the full system; MSW in CI mirrors the contract.
- [ ] Resilience/security (§13.10): timeouts/retries/idempotency keys, CSP/security headers, httpOnly cookies, dependency scanning.
- [ ] Load testing: Lighthouse CI + web-vitals budgets in CI.
- [ ] Drills & cost: rollback/queue-replay drills rehearsed quarterly, per-app cost tags + budget alerts, multi-region decision documented.
