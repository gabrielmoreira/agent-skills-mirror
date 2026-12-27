# InnoScale Development Guidelines

This file is the instruction set for changing the code. Cursor loads it into the coding agent on every turn. **From-zero local setup, env, secrets, and deploy** are in `docs/ops/开发说明.md` (start at「从零开始：本地开发」). Current topology is `docs/architecture/架构.md`; runtime image and sandbox secret boundaries are `docs/architecture/OpenCode运行时镜像.md` and `docs/architecture/沙箱密钥隔离.md`. Command names live in `package.json`.

Product name is **InnoScale** (`innoscale` in code, packages, Compose, cookies, CLI, and SSM). Do not reintroduce InnoBuddy / InnoClaw identifiers except in one-shot migration/compat paths.

When those sources conflict, use them in this order:

1. `AGENTS.md` for how to change the code
2. `package.json` scripts
3. `docs/ops/开发说明.md` for running and deploying

The online VM is production. Pre (`https://pre.innoscale.cn`, SSM `innoscale-docker-pre`) is a separate CVM on the same stack that **shares** prod business DB (`innoscale`), billing DB (`innoscale_billing`), and the prod COS bucket; sandboxes stay on the pre AGS tool/Relay, isolated by `CONTROL_PLANE_ENV=pre` vs `prod`. Parallel pre stacks (`pre2`, `pre3`) follow the same data-plane sharing with their own `CONTROL_PLANE_ENV`. Pre start runs migrations against those shared schemas—only ship backward-compatible migrations that already passed daily. See「预发环境」in `docs/ops/开发说明.md`.

**Non-production releases go through CI.** Publish Daily and every pre stack from [ci.innoscale.cn](https://ci.innoscale.cn/) using a pushed remote branch or PR. Do not pack the local worktree, build release images on a workstation, SSH onto a pre VM to rebuild the app, or hand-edit a running env. Production cutover reuses CI-accepted Web/API artifacts; it is not a workstation `docker-up-online` deploy. Do not run `./scripts/docker-up-online.sh`, edit the online env file, or try migrations against the online container until the change has been verified in the local container and on pre through CI. Do not start the product with PM2. Local product stack (gateway + web + api) starts only through `scripts/docker-up-local.ps1` / `scripts/docker-up-local.sh`. Host `npm run dev` starts the Vite SPA and the Fastify API together for local work; it does not replace Docker, the gateway, or Keycloak.

Node.js `24+` (`package.json` `engines`). Use `npm`. The database is MySQL 8 through Drizzle (`DATABASE_URL=mysql://...`); see `docs/ops/数据库.md`.

## Docker And Secrets

- App runs only via Docker. Local entry: `scripts/docker-up-local.ps1` / `scripts/docker-up-local.sh`. Daily and pre releases go through [CI](https://ci.innoscale.cn/); see「发布到预发」in `docs/ops/开发说明.md`. Do not treat `scripts/docker-up-pre.sh` or `scripts/docker-up-online.sh` as the agent release path.
- Start scripts set `COMPOSE_PROJECT_NAME=innoscale` so image/container names stay on brand even if the host folder is still named something else.
- One shared base image: `BASE_IMAGE` / `innoscale-base` (`Dockerfile.base`: Ubuntu + Node + build tools + api runtime apt deps `docker.io` / `libreoffice-impress` / `fonts-noto-cjk`). Canonical CCR ref: `ccr.ccs.tencentyun.com/innoscale/innoscale-base:24.04-node24.22.3` (private). Login: `scripts/docker-ccr-login.ps1` / `.sh` (`CCR_USERNAME`/`CCR_PASSWORD` or Desktop `CCR-Login.csv`). `docker-up-*` call `docker-ensure-base` (local → CCR pull → build). Publish with `docker-build-base --push` / `-Push` only when `Dockerfile.base` changes. `web` / `api` build from it (each runs its own `npm ci`). `BASE_IMAGE` is `localhost/innoscale-base:…` on Windows Docker Desktop and short `innoscale-base:…` on Linux (pre/online). There is no `innoscale-deps` / `DEPS_IMAGE` layer.
- **Cloud topology:** workstation/online CVM runs `web` (SPA) + `api` (control plane) + an Nginx gateway (same-origin `/auth` → Keycloak) + an optional `opencode` sidecar. Product HTTP and `drizzle/` migrations run in `apps/api` at startup. Business MySQL and Keycloak (plus Keycloak’s own MySQL) live on Tencent Cloud as separate daily / prod stacks. **Architecture (layers, modules, request paths):** `docs/architecture/架构.md`. Runbook: `docs/ops/开发说明.md`. Deploy/user topology: `docs/architecture/用户与数据隔离.md`.
- App env sets `DATABASE_URL` + `AUTH_OIDC_*` + `COS_*` (no `KC_DB_*`). Browser issuer is same-origin `/auth/realms/...`; token/jwks hit Keycloak upstream directly. Local → daily MySQL / daily Keycloak / COS 桶 `innoscale-agent-history-daily-*`. Online → prod MySQL / prod Keycloak / COS 桶 `innoscale-agent-history-prod-*`. Prod still may serve live data from database `innoclaw` until cutover to pre-created `innoscale`. Agent 会话正文在腾讯云 COS，按 `workspace.ownerUserId` 分前缀；桶名与 CAM 密钥经 SSM（`innoscale-docker-local` / `innoscale-docker-online`）物化，daily 与 prod 互不能写对方桶。MySQL 不存对话 blob。
- `docker-up-local` / `docker-up-online` call `scripts/assert-mysql-url.py` (and check upstream OIDC discovery) before `compose up` with the gateway overlay. They do not start host MySQL or local Keycloak.
- Sealed env files live in `config/secrets/`. Secrets are Tencent Cloud SSM references (`ssm:AUTH_SECRET`, …). SSM secret names: `innoscale-docker-local`, `innoscale-docker-online`, `innoscale-docker-pre`. Pre’s `DATABASE_URL` / `BILLING_DATABASE_URL` / `COS_*` must resolve to the same prod resources as online; `CONTROL_PLANE_ENV` is `pre` / `prod` / `daily`. Publish/materialize with `scripts/ssm-env.ps1` / `scripts/ssm-env.sh`. Never commit `.env.docker.local` / `.env.docker.online` / `.env.docker.pre` or plaintext cloud API keys.
- Auth cookies are `INNOSCALE_session*`. The `plugins/` CLI and `bin.innoscale` are gone.

## Frontend SPA (`apps/web`)

- `apps/web` has its own `tsconfig`, ESLint and Vitest configs; the root `tsc` and Vitest skip `apps/`, and the root ESLint skips `apps/web` only (`apps/api` has no config of its own and is linted from the root). The root is not an npm workspace, so use `npm --prefix apps/web run <script>` (`dev`, `typecheck`, `lint`, `test`, `build`).
- Production browser entry is the Compose service `web` (Vite SPA). All `/api` goes to `api`. `vite` is the specified dev mode for `apps/web`; `VITE_API_MOCK=1 npm --prefix apps/web run dev` serves a mock control plane from the dev server.
- `apps/web/mock-app/` is a stand-in for the official OpenCode App build, used only by that mock mode. Business code must not import it, and it must not reach the production bundle; `apps/web/src/api/mock/` and `vite.mock.ts` are under the same rule.
- Business code must not import `resource/opencode`. The official App is loaded through the manifest contract in `apps/web/src/features/agent-runtime/opencode/`. Agent interaction lives only inside `#opencode-slot`.
- The session rail reads COS through the existing `/api/workspaces/:id/agent-sessions/**` routes. Do not add a second source of truth for sessions.
- Open contracts with the control plane and the Runtime owner, plus what is not done yet: `apps/web/README.md`.

## Keycloak Daily And Prod

Daily and prod are separate Keycloak realms. `docker-up-local` / `docker-up-online` only probe OIDC discovery, then start the app and gateway. They do not copy authentication flows or the login theme. A login/register mismatch is realm drift. Fix that realm. Do not start by changing application redirects.

Daily is the reference for realm `innoscale`: `browserFlow=browser-idf`, `loginTheme=innoscale`, `registrationFlow=innoscale-registration`. Inside `browser-idf forms`, `auth-username-form` is REQUIRED and ordered before REQUIRED `auth-password-form`; `auth-username-password-form` stays DISABLED. Discovery HTTP 200 does not prove this. An unauthenticated `/api/auth/oidc/start` that returns 400 `login-error` with 「邮箱或密码不正确」 means the password form ran before any username was collected. The theme then treats that copy as an unknown account and opens registration. Procedure, including why `raise-priority` is a no-op when both priorities are 0: `docs/ops/开发说明.md` §7.1.

Do not delete users or copy identities across environments. Theme auto-redirect lives in `deploy/keycloak/themes/innoscale/login/resources/js/innoscale-auth.js`; repair the flow before editing that script. The registration-resume provider is `deploy/keycloak/providers/registration-resume`.

## Where Code Belongs

Product code and the runbook:

- `src/` shared libraries imported by `apps/api` (and some shared types used by `apps/web` via path aliases where configured).
- `scripts/` repository scripts
- `drizzle/` database migrations
- `docs/ops/开发说明.md` local and online runbook
- `public/` shipped static assets (plus optional local-only `public/opencode-app/`, not committed)
- `site/` homepage images
- `Dockerfile.base` shared Ubuntu+Node(+api apt) base; `apps/api/Dockerfile` and `apps/web/Dockerfile` are the Compose image builds.
- `apps/api/` Fastify control plane: product `/api` and the agent runtime. Never imports `next`. Runs `drizzle/` migrations at startup.
- `deploy/opencode/` OpenCode runtime image and config
- `apps/web/` frontend SPA (Vite + React) that hosts the official OpenCode App; Compose service `web` is the browser page entry.

Scratch. Do not import these into shipped code:

- `reference/`
- `.worktrees/`
- `.superpowers/`
- `.venv-docs/`
- `batch-test-logs/`
- `test-results/`
- `tmp-playwright-review/`
- `.runtime/`

Do not commit secrets, `.env.docker.local`, `.env.docker.online`, `.runtime/`, or build output.

## Before Editing

- Run `git status --short` before a large edit. A dirty worktree is shared until you confirm otherwise. Do not overwrite or revert changes you did not make.
- Name the shared contract you might touch: schema, env vars, route response shapes, tool names, persisted session keys, contributor-facing commands.
- Keep one change to one user-visible problem. Re-read a file before editing it if it may have changed.
- If setup, deploy, or an operator-facing env var changes, update `docs/ops/开发说明.md` in the same change. If a new env var is read at startup, update the start scripts that generate `.env.docker.local` and `.env.docker.online`.

## Validation

Before review:

```bash
npm run lint
npm test
npx tsc --noEmit
npm run build
```

`npm run build` builds `apps/web` (Vite) and then `apps/api` (tsup). `npx tsc --noEmit` is the fast type check of the root shared tree under `src/`. `npm run build` is the production check for the SPA and the control plane.

## Dialogue Acceptance

Browser acceptance for agent dialogues lives in `accept/dialogue-lifecycle-selenium`. Drive the real product UI with Selenium: select the session in the rail and click Continue (「启动沙箱并继续对话」). A page-injected API script is not this acceptance.

- Concurrency N means N dialogues running at the same time inside one browser window. One window, one tab, N rail sessions.
- Reuse a browser window or session cookie that is already signed in. A restart reuses that login; it does not open another login window.
- Run the loop and fix what breaks in the same pass. When the run goes quiet, inspect the page and the log before continuing. The runner itself treats a long stretch with no new progress as stuck, records that, releases the sandbox, and moves on.
- The build you are looking at has to be the one you just changed. Watch the local stack by running acceptance against local. Watch pre only after that change is deployed to pre through CI. An edit that stays in the local accept scripts runs against the target environment directly. Do not SSH to a pre VM to inspect or rebuild the stack as a substitute for the CI task record.
- Prove resume: leave a running dialogue, open the other, then come back. The same session continues.

## Database

- `src/lib/db/schema.ts` is the schema source of truth.
- Generate and commit the matching migration under `drizzle/`.
- Apply it locally with `npx drizzle-kit migrate` before review.
- MySQL rules: index, key and foreign-key strings must be `varchar`; free text is `longtext`; constraint names are at most 64 characters; tables use `utf8mb4_bin`, so use `likeIgnoreCase` for case-insensitive `LIKE`; there is no `RETURNING`, so read the row back after writing.
- `TEST_DATABASE_URL` enables the MySQL integration tests; they are skipped without it.
- Do not edit an already committed migration unless you are fixing unreleased local work and know which databases it will affect.
- If seed data or migration helpers change, review `src/lib/db/` and the startup path that uses them.

## API Routes

- Product HTTP lives in `apps/api` (Fastify plugins under `apps/api/src/product/` and related modules). Handlers do parsing, auth, validation, status codes, and response shape.
- Put reusable logic in `src/lib/` or `src/core/`.
- Return `4xx` for caller mistakes. Prefer shared error helpers already used by the control plane.
- Cover behavior changes in the colocated `*.test.ts`.

## Agent, Tools, And Deep Research

- Keep prompts, provider wiring, tool registration, and orchestration out of UI components and route handlers.
- Tool availability and privilege boundaries live in `src/lib/ai/tool-names.ts` and `src/lib/ai/tools/` where those modules still exist for shared policy; agent execution itself is OpenCode via the Gateway.
- New tools default to least privilege. High-risk tools require an explicit opt-in, the same split as `ALL_TOOLS` and `K8S_TOOLS`.
- A new tool, mode, provider, or role needs a stable name, allow and deny tests, and a `docs/ops/开发说明.md` note only when an operator must configure it.
- Validate workspace paths, tool inputs, and execution context through shared helpers. Do not add filesystem or exec access that skips workspace validation.
- Prompt, doctrine, and role text live in code-backed prompt files or registries, not inline UI strings. Update parsers, status names, and UI copy together.
- Streaming or resume changes must be reviewed across the control-plane Gateway, runtime routes, and any localStorage or session-key consumer.
- Deep-research roles, doctrine, workflow policy, and UI assumptions stay aligned across `src/lib/deep-research/` and the control-plane product routes that expose them.
- Remote execution and cluster operations stay auditable and behind an explicit config or approval gate.
- Surface failures. Do not add a silent fallback when provider or orchestration branching changes.

## Agent Runtime

`AGENT_RUNTIME` must be `opencode` (or unset, which defaults to `opencode`). Any other value fails startup (`src/lib/agent-runtime.ts`). `POST /api/agent` answers **410**.

- `opencode`: agent sessions run on OpenCode 2.4.3 through the control plane (`apps/api`).
- `apps/api` reuses transport-free modules under `src/lib` (`auth/session-context.ts`, `auth/session-token.ts`, `auth/session-signature.ts`, `auth/workspace-access.ts`, `db`, `storage/agent-history.ts`).
- Authenticate with `apps/api/src/auth.ts`, which checks the signature cookie too; never read the session cookie directly.
- Runtime sessions live in MySQL (`agent_runtime_sessions`), keyed by the product session. Resolve session ids and directories from the authenticated mapping, never from the client.
- Before `apps/web` mounts the official App it calls `GET /api/agent-runtime/config` and `GET|POST /api/workspaces/:workspaceId/agent-sessions/:sessionId/runtime`. `open` never starts anything; `continue` binds the product session and creates its first runtime session through `gateway/upstream.ts`. These routes refuse with 403, never 404 (the frontend reads a 404 as “no such interface yet”), and every error body carries a `code`. Their shapes are pinned by `apps/api/src/testing/fixtures/agent-runtime.json`, which the frontend's tests read too: change both sides together.
- Never translate OpenCode events into UI messages. The control plane forwards the runtime's HTTP and SSE unchanged.
- The browser reaches the runtime only through the Gateway (`/api/opencode/*`, `apps/api/src/gateway/`). Its route policy is a denylist in `gateway/policy.ts`, judged on the decoded and resolved path. When the runtime version changes, compare its route list against that file before upgrading.
- Validate with `npm --prefix apps/api run typecheck && npm --prefix apps/api test` in addition to the root commands. When the Gateway, the runtime routes or the runtime version change, also run `scripts/opencode-smoke.sh`: it exercises them against a real OpenCode 2.1.4 (gate 4 is the evidence for gate I1; gate 5 compares the runtime routes' real answers with the shared fixture and sends the official App's first requests through the Gateway; `scripts/opencode-smoke.sh browser` runs the real `apps/web` pages against the control plane with a probe page in place of the official App, the runbook's gate 6). Runtime facts and local setup are in `docs/ops/开发说明.md`, section「Agent 运行时：OpenCode」.

## Layout And Tests

- Features live under `src/components/`. Domain logic lives under `src/lib/`.
- Tests sit next to the code as `*.test.ts` or `*.test.tsx`.

## Commits

Preferred branch prefixes: `feature/`, `fix/`, `docs/`, `chore/`.

```text
<type>(<scope>): <summary>
```

Examples: `feat(agent): add runtime capability probe`, `fix(workspace): guard invalid root path`.

### WorkBuddy Collaboration Markers

A WorkBuddy session may continue work that Codex left uncommitted in the same tree. Keep the two sides separable:

- Start the subject with `[workbuddy]`, e.g. `[workbuddy] fix(research-ideation): retry empty model output`.
- Add trailers `WorkBuddy-Session: <session id>` and `WorkBuddy-Base: <HEAD sha when the session started>`.
- Tag every WorkBuddy commit with an annotated tag `workbuddy/YYYYMMDD-HHmm-<slug>`.
- Never amend, rebase, or force-push Codex commits; append new commits on top.
- Inspect or restore: `git tag -l 'workbuddy/*'`, `git show <tag>`, `git revert <tag>`.
- Stage only WorkBuddy files. Leave Codex's uncommitted changes in the working tree unless asked to checkpoint them.

## Handoff

State what changed and why, which shared contracts are risky, the validation commands and their results, and any follow-up. Use Summary, Contracts, Validation, Follow-ups when that fits.
