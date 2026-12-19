# Local Studio Development Guide

All contributors (product, ops, frontend, backend, and coding agents) use one unified local command—`npm run dev`—so local Studio always renders the exact same cloud UI variant as deployed environments.

## 1. One-Time Setup

1. Ensure Node.js matches the version pinned in `.github/workflows/ci.yml` (`>= 22.18.0`).
2. Configure npm registry credentials if your checkout uses private internal packages, then run `npm install`.
3. Create a gitignored `.env.local` in the repository root pointing to your staging/test cloud origin:

```bash
APP_REMOTE_STUDIO_ORIGIN=https://<your-staging-host>
```

> Never commit internal hostnames, session cookies, or tokens. `.env.local` is already ignored by `.gitignore`.

## 2. Frontend-Only UI Development (Default, ~0.4s Startup)

No Docker, Postgres, Redis, or S3 is needed when editing Studio UI (`studio/src/`):

```bash
npm run dev
# Or override the target environment once without editing .env.local:
npm run dev -- --target=https://<your-staging-host>
```

Open `http://127.0.0.1:5173/explore`:
- Vite hot-reloads edits in `studio/src/` immediately.
- Cloud shell `<meta>` tags (`openmotion-runtime`, `openmotion-auth`, `cloud-features`, `openmotion-preview-origin`) are synced automatically from the target environment so local UI matches cloud behavior 1:1.
- API requests (`/api`, `/motion-api`, `/cloud-api`, `/design-api`, `/auth`, WebSockets) proxy directly to the target environment with local `Origin`/`Referer` rewriting so cookie-authenticated writes pass CSRF checks without relaxing remote server security.

### Testing Signed-In Flows
- Guest views work immediately without credentials.
- Start a full-page sign-in from the local Studio page. The browser signs in on the target environment and returns to the original local route in the same tab. Keep using the local URL and port printed by Vite to see your edits.
- You can also open `/__dev-auth` on the local server and select **Sign in with Studio and return to the local preview**. Manual cookie or token overrides take precedence over browser sign-in. Clear them before using this flow.

## 3. Full-Stack Local Cloud Backend (Optional, Docker)

Use `--local-backend` only when modifying backend routes, services, or database migrations under `src/`:

```bash
docker compose -f deploy/docker-compose.services.yml -f deploy/docker-compose.studio-dev.yml up -d --wait postgres redis s3

# Host-process settings for the default local Compose credentials and ports.
export DATABASE_URL=postgresql://openmotion:openmotion_local_dev@127.0.0.1:5432/openmotion
export REDIS_URL=redis://127.0.0.1:6379
export S3_ENDPOINT=http://127.0.0.1:9000 S3_BUCKET=openmotion
export S3_ACCESS_KEY_ID=openmotion S3_SECRET_ACCESS_KEY=openmotion_local_dev
export MODEL_GATEWAY_MODE=mock APP_PUBLIC_ORIGIN=http://127.0.0.1:4174
export S3_CORS_ALLOWED_ORIGINS=http://127.0.0.1:5173
npm run db:migrate && npm run s3:init
npm run dev -- --local-backend
```

This launches the exact cloud backend (`src/entrypoints/api.ts`, `AUTH_MODE=dev`) on `127.0.0.1:4174` together with Studio Vite HMR on `127.0.0.1:5173`.

## 4. Change Boundaries & Cloud Safety Checklist

| Zone | Paths | Review & Safety Rules |
| --- | --- | --- |
| **Green (UI & content)** | `studio/src/` UI/CSS/copy/i18n/art, `templates/games/` | Routine UI changes; run `npm run typecheck:studio`, `npm run check`, and affected `npm run test:studio`. |
| **Yellow (Routing & perf)** | `studio/vite*.ts`, `studio/src/router/`, `studio/src/utils/cloudRuntime.ts`, `shared/` | Verify bundle/image budgets (`explorePerfBudget.test.ts`, `mediaPerfBudget.test.ts`) and build (`npm run build:studio`). |
| **Red (Cloud backend & infra)** | `src/`, `src/db/migrations/`, `gateway/`, `server.ts`, `deploy/`, `package.json` | Requires backend owner review and full cloud verification (`npm run typecheck:cloud`, `npm run typecheck:backend`, `npm run test:cloud`). |

Before opening a PR, verify:
- **No traffic amplification**: never add raw `setInterval` polling in `studio/src/`; use `useVisibilityPolling` and avoid cache-busting random params on public GET requests.
- **Image & bundle discipline**: convert static showcase/hero images to WebP (≤ 150 KB each), lazy-load non-critical below-the-fold/tab modules, and do not import `playerStore`, `GameStudio`, or eager `gameBundledCatalog` into unrelated routes.
- **Multi-replica backend safety**: never rely on local disk or unbounded process-local `Map` caches in `src/`; keep caches bounded with TTL + singleflight + allow-listed keys, project only required DB columns, and enforce `403` authz + CSRF on mutating routes.
