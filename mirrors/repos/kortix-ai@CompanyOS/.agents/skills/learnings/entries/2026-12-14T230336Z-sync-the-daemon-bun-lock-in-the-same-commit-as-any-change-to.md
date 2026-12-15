---
recorded: 2026-12-14T23:03:36Z
incident_date: 2026-12-14
---
# Sync the daemon bun.lock in the same commit as any change to its package.json

**Rule:** `apps/kortix-sandbox-agent-server` has its own `bun.lock`, outside the pnpm workspace lockfile. A change to its `package.json` (a Dependabot bump included) ships with `bun install --lockfile-only` run there with the Bun in `engines.bun`, and the updated `bun.lock` in the same commit. The API image installs the daemon with `bun install --frozen-lockfile` and fails on any drift.

**Trigger surface:** Merging a dependency bump that touches `apps/kortix-sandbox-agent-server/package.json`, or editing that file by hand.

**Incident:** 2026-12-14. Dependabot #13428 bumped `node-forge` in the daemon's `package.json` and in `pnpm-lock.yaml`, not in the daemon's `bun.lock`. The next Deploy Dev failed at "Build API image": `lockfile had changes, but lockfile is frozen`. The frontend, gateway and dev CLI deployed; the API and the sandbox daemon stayed on the previous build until the lockfile was synced.

**Enforcement:** `.github/workflows/kortixd-lockfile.yml` runs `bun install --frozen-lockfile` with `engines.bun` on every push to `dev` that changes the daemon's `package.json` or `bun.lock` (~1 min, non-blocking, visible on the commit). `ci.yml` runs the same install on the release pull request into `prod`.
