---
recorded: 2026-12-06T17:40:43Z
incident_date: 2026-12-03
---
# Import ./environment-secret first in every API entry; a module that reads process.env at load must hydrate the secret blob itself

**Rule:** Keep `import './environment-secret'` the first import of `apps/api/src/index.ts` and `src/worker.ts`. A module that reads `process.env` at load (logger, config) calls `hydrateEnvironmentSecret()` itself, as `config.ts` and `lib/logger.ts` do. When you add a log source, check that lines from the web role arrive, not only the worker's.

**Trigger surface:** adding an import to an API entry file; adding a module-level `process.env` read; moving prod to a new region or log source.

**Incident:** 2026-12-03, release 0.16.12 (PR #13602) put a phone import above `./environment-secret`. It loaded `lib/logger` before ECS expanded `KORTIX_ENV_JSON`, so every prod and dev web process ran without `BETTERSTACK_API_LOG_TOKEN` for 3 days: no `Request completed:` line, no web warn or error in Better Stack. The worker kept shipping, which hid the gap; the infra sweep's route-5xx and latency detectors saw nothing. Fixed in PR #13908.

**Enforcement:** `apps/api/src/__tests__/unit-logger-environment-secret.test.ts`: the logger reads `LOG_LEVEL` from `KORTIX_ENV_JSON` when it loads first, and both entries import `./environment-secret` first. Gap: nothing alerts when a role stops shipping; none yet: a Better Stack check that web-role lines arrived in the last 15 min.
