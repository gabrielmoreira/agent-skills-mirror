---
recorded: 2026-12-22T03:20:03Z
incident_date: 2026-12-22
---
# Build the web app with vercel build or next build only on the 32 GB runner tier with 3 page workers

**Rule:** Every CI job that builds `apps/web` (`next build`, or `vercel build` through `infra/scripts/vercel-deploy-prebuilt.sh`) runs on `CI_RUNNER_XL` (32 GB) with `CIRCLE_NODE_TOTAL: "4"`. Each Next.js process gets a 6 GB heap and Next starts one page worker per CPU - 1, so the 16 GB tier cannot hold them.

**Trigger surface:** Adding or moving a workflow job that builds the web app, or changing its runner, worker count or `NODE_OPTIONS`.

**Incident:** 2026-12-22, v0.18.24. PR #14811 moved three web builds to the 32 GB tier, but the staging and prod `deploy-web-vercel` jobs stayed on 16 GB. A staging fix-forward deploy then lost its page workers to `SIGKILL` 4 times in a row, and the release waited about 45 min. PR #14899 moved both jobs.

**Enforcement:** `tests/unit/image-build-speed-workflow.test.ts` ("the web build on the release path has memory for every Next.js process") names each web-building job, the staging and prod Vercel jobs included. None yet for a new job: the test lists jobs by name, so a new web-building job must be added to it.
