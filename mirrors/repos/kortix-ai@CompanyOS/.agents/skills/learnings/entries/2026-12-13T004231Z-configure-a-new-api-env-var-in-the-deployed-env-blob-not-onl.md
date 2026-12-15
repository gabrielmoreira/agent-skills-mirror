---
recorded: 2026-12-13T00:42:31Z
incident_date: 2026-12-13
---
# Configure a new API env var in the deployed env blob, not only in .env.dev

**Rule:** A deployed API reads its env from the environment's secret blob, not from `apps/api/.env.dev`. Put a new API variable in the blob before you rely on it on dev. A provider that falls back to another target when its own variable is missing must not fall back to a different environment's service: make it off instead.

**Trigger surface:** Adding an API env var, or a provider target with a fallback, then testing on dev.

**Incident:** The `managed_pi` provider (PR #14410) read `MANAGED_PI_API_URL` / `MANAGED_PI_API_KEY` and fell back to `PLATINUM_API_URL` / `PLATINUM_API_KEY`. The URL was committed only in `.env.dev`, so the dev API never saw it. A flagged synthetic dev project then tried to create its session on the production Platinum. The create was refused and undone. No data moved.

**Enforcement:** `apps/api/src/managed-pi/target.test.ts` asserts that Managed PI is off without both `MANAGED_PI_*` variables (PR #14438). No generic check yet: a deploy-time check that every variable `.env.dev` sets exists in the blob would catch the first half.
