# InnoScale Development Guidelines

This file is the instruction set for changing the code. Cursor loads it into the coding agent on every turn. **From-zero local setup, env, secrets, and deploy** are in `docs/开发说明.md` (start at「从零开始：本地开发」). Command names live in `package.json`.

Product name is **InnoScale** (`innoscale` in code, packages, Compose, cookies, CLI, and SSM). Do not reintroduce InnoBuddy / InnoClaw identifiers except in one-shot migration/compat paths.

When those sources conflict, use them in this order:

1. `AGENTS.md` for how to change the code
2. `package.json` scripts
3. `docs/开发说明.md` for running and deploying

There is no staging environment. The online VM is production. Do not run `./scripts/docker-up-online.sh`, edit the online env file, or try migrations against the online container until the change has been verified in the local container. Do not start the app with `npm run dev`, `npm run dev:no-auth`, `npm start`, or PM2.

Node.js `24+` (`package.json` `engines`). Use `npm`. The database is MySQL 8 through Drizzle (`DATABASE_URL=mysql://...`); see `docs/database.md`.

## Docker And Secrets

- App runs only via Docker. Local entry: `scripts/docker-up-local.ps1` / `scripts/docker-up-local.sh`. Online entry: `scripts/docker-up-online.sh`.
- Start scripts set `COMPOSE_PROJECT_NAME=innoscale` so image/container names stay on brand even if the host folder is still named something else.
- App image builds from `DEPS_IMAGE` (`innoscale-deps`, skips `npm ci`) then `BASE_IMAGE` (`innoscale-base`) for builder/runner. Build deps with `scripts/docker-build-deps.ps1` / `.sh` (builds base if missing). Start scripts build base/deps when missing. Override with `DEPS_IMAGE` / `BASE_IMAGE` (or `INNOSCALE_*`).
- **Cloud topology:** workstation/online CVM runs the `innoscale` app container plus an Nginx gateway (same-origin `/auth` → Keycloak). Business MySQL and Keycloak (plus Keycloak’s own MySQL) live on Tencent Cloud as separate daily / prod stacks. Architecture diagrams: `docs/开发说明.md`, `docs/用户与部署说明.md`.
- App env sets `DATABASE_URL` + `AUTH_OIDC_*` + `COS_*` (no `KC_DB_*`). Browser issuer is same-origin `/auth/realms/...`; token/jwks hit Keycloak upstream directly. Local → daily MySQL / daily Keycloak / COS 桶 `innoscale-agent-history-daily-*`. Online → prod MySQL / prod Keycloak / COS 桶 `innoscale-agent-history-prod-*`. Prod still may serve live data from database `innoclaw` until cutover to pre-created `innoscale`. Agent 会话正文在腾讯云 COS，按 `workspace.ownerUserId` 分前缀；桶名与 CAM 密钥经 SSM（`innoscale-docker-local` / `innoscale-docker-online`）物化，daily 与 prod 互不能写对方桶。MySQL 不存对话 blob。
- `docker-up-local` / `docker-up-online` call `scripts/assert-mysql-url.py` (and check upstream OIDC discovery) before `compose up` with the gateway overlay. They do not start host MySQL or local Keycloak (`keycloak-local.*` is retired).
- Sealed env files live in `config/secrets/`. Secrets are Tencent Cloud SSM references (`ssm:AUTH_SECRET`, …). SSM secret names: `innoscale-docker-local`, `innoscale-docker-online`. Publish/materialize with `scripts/ssm-env.ps1` / `scripts/ssm-env.sh`. Never commit `.env.docker.local` / `.env.docker.online` or plaintext cloud API keys.
- CLI plugin path is `plugins/innoscale-cli` (bin `innoscale`). Auth cookies are `INNOSCALE_session*`.

## Keycloak Daily And Prod

Daily and prod are separate Keycloak realms. `docker-up-local` / `docker-up-online` only probe OIDC discovery, then start the app and gateway. They do not copy authentication flows or the login theme. A login/register mismatch is realm drift. Fix that realm. Do not start by changing application redirects.

Daily is the reference for realm `innoscale`: `browserFlow=browser-idf`, `loginTheme=innoscale`, `registrationFlow=innoscale-registration`. Inside `browser-idf forms`, `auth-username-form` is REQUIRED and ordered before REQUIRED `auth-password-form`; `auth-username-password-form` stays DISABLED. Discovery HTTP 200 does not prove this. An unauthenticated `/api/auth/oidc/start` that returns 400 `login-error` with 「邮箱或密码不正确」 means the password form ran before any username was collected. The theme then treats that copy as an unknown account and opens registration. Procedure, including why `raise-priority` is a no-op when both priorities are 0: `docs/开发说明.md` §7.1.

Do not delete users or copy identities across environments. Theme auto-redirect lives in `deploy/keycloak/themes/innoscale/login/resources/js/innoscale-auth.js`; repair the flow before editing that script. The registration-resume provider is `deploy/keycloak/providers/registration-resume`.

## Where Code Belongs

Product code and the runbook:

- `src/` application code
- `scripts/` repository scripts
- `drizzle/` database migrations
- `docs/开发说明.md` local and online runbook
- `public/` shipped static assets
- `site/` homepage images
- `Dockerfile` / `Dockerfile.base` app and reusable base images
- `plugins/innoscale-cli/` local CLI plugin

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
- If setup, deploy, or an operator-facing env var changes, update `docs/开发说明.md` in the same change. If a new env var is read at startup, update the start scripts that generate `.env.docker.local` and `.env.docker.online`.

## Validation

Before review:

```bash
npm run lint
npm test
npx tsc --noEmit
NEXT_TELEMETRY_DISABLED=1 npm run build
```

`npm run build` runs `npm run verify:standalone`. The build fails if the standalone artifact is missing the compiled authentication proxy or contains runtime data, credentials, backups, repository source, tests, documentation, or local scratch. Keep new runtime paths outside the Docker build context. Change the verifier only when a shipped runtime asset is intentionally required.

`npx tsc --noEmit` is the fast type check. `npm run build` is the production check.

## Database

- `src/lib/db/schema.ts` is the schema source of truth.
- Generate and commit the matching migration under `drizzle/`.
- Apply it locally with `npx drizzle-kit migrate` before review.
- MySQL rules: index, key and foreign-key strings must be `varchar`; free text is `longtext`; constraint names are at most 64 characters; tables use `utf8mb4_bin`, so use `likeIgnoreCase` for case-insensitive `LIKE`; there is no `RETURNING`, so read the row back after writing.
- `TEST_DATABASE_URL` enables the MySQL integration tests; they are skipped without it.
- Do not edit an already committed migration unless you are fixing unreleased local work and know which databases it will affect.
- If seed data or migration helpers change, review `src/lib/db/` and the startup path that uses them.

## API Routes

- `src/app/api/**/route.ts` handles HTTP only: parsing, auth, validation, status codes, response shape.
- Put reusable logic in `src/lib/` or `src/core/`.
- Return `4xx` for caller mistakes. Use `src/lib/api-errors.ts` for non-streaming JSON errors.
- Cover behavior changes in the colocated `route.test.ts`.

## Agent, Tools, And Deep Research

- Keep prompts, provider wiring, tool registration, and orchestration out of UI components and route handlers.
- Tool availability and privilege boundaries live in `src/lib/ai/tool-names.ts` and `src/lib/ai/tools/`.
- New tools default to least privilege. High-risk tools require an explicit opt-in, the same split as `ALL_TOOLS` and `K8S_TOOLS`.
- A new tool, mode, provider, or role needs a stable name, allow and deny tests, and a `docs/开发说明.md` note only when an operator must configure it.
- Validate workspace paths, tool inputs, and execution context through shared helpers. Do not add filesystem or exec access that skips workspace validation.
- Prompt, doctrine, and role text live in code-backed prompt files or registries, not inline UI strings. Update parsers, status names, and UI copy together.
- Streaming or resume changes must be reviewed across the API route, `src/lib/agent/agent-stream-manager.ts`, and any localStorage or session-key consumer.
- Deep-research roles, doctrine, workflow policy, and UI assumptions stay aligned across `src/lib/deep-research/`, `src/app/api/deep-research/`, and `src/components/deep-research/`.
- Remote execution and cluster operations stay auditable and behind an explicit config or approval gate.
- Surface failures. Do not add a silent fallback when provider or orchestration branching changes.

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
