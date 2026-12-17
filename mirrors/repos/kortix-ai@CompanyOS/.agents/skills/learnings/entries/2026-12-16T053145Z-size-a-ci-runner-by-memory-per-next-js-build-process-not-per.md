---
recorded: 2026-12-16T05:31:45Z
incident_date: 2026-12-16
---
# Size a CI runner by memory per Next.js build process, not per job: Next starts one worker per CPU and each inherits the heap limit

**Rule:** Before you pick a runner for a `next build`, multiply the processes by the heap limit. Next.js starts one static-page worker per CPU minus one, and each worker inherits `NODE_OPTIONS=--max-old-space-size`. A bigger runner with more CPUs gets more workers and no more memory per process unless the worker count is capped (`CIRCLE_NODE_TOTAL`, or `experimental.cpus`).

**Trigger surface:** Changing the runner, `NODE_OPTIONS` or the Next.js config of a job that runs `pnpm --filter ./apps/web build`.

**Incident:** 2026-12-16, release v0.18.16: the CI `Frontend build` on the 16 GB Platinum runner died with `Next.js build worker exited with code: null and signal: SIGKILL` (3 workers plus the main process, 6 GB heap each). The same job was `Killed` during the Turbopack compile on 2026-12-07. A rerun passed. The fix moved the job to the 32 GB tier `CI_RUNNER_XL`. The first proof run on it started 7 workers (about 4 GB per process, as before), so `CIRCLE_NODE_TOTAL: "4"` caps them at 3 (PR #14636).

**Enforcement:** `tests/unit/image-build-speed-workflow.test.ts` allows only the tier variables `CI_RUNNER_(S|M|L|XL|L_ARM|M_2204)` with a free default. Nothing checks the worker cap yet.
