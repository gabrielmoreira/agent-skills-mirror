---
recorded: 2026-12-19T00:39:32Z
incident_date: 2026-12-19
---
# Typecheck every package after your last edit, a test-only edit included: the dev deploy type-checks test files and refuses to roll

**Rule:** After the last edit of a change, run the typecheck of every package it touched, the three Deploy Dev runs included (`pnpm --filter kortix-api typecheck`, `pnpm --filter @kortix/llm-gateway-server typecheck`, `pnpm --filter Kortix-Computer-Frontend typecheck`). A test-only edit counts: both typechecks cover `src/**/*.test.ts(x)`, and a passing `bun test` does not type-check the file it runs.

**Trigger surface:** Adding or changing a test late in a PR, often to answer a review finding, after the typecheck already ran on an earlier head.

**Incident:** 2026-12-19, #14789 (merged as `20c3d8efb9`). Two test lines failed `tsc`: `integration-drive-people-shares.test.ts:756` (TS2339 on a `{}` listing) and `folder-access-dialog.test.tsx:483` (TS2339, a `let` reset to `null` narrowed to `never`). Both tests passed under `bun test`. Deploy Dev run 50417056281 stopped at "Typecheck API" and run 50417897772 at "Typecheck web": `deploy-api-ecs` and `deploy-web-ecs` need that job, so no API roll ran from 00:21Z, when the first run stopped, to 01:01Z, when the third run (`d49bac77f2`) rolled it: 40 min, for every merge queued behind them. The DB migration and the dev CLI prerelease do not wait for it and ran. Fixed forward by #14799 and #14800. Dev never served a broken build.

**Enforcement:** Deploy Dev's "Typecheck the deploy tree" job (`.github/workflows/deploy-dev.yml`) goes red before any roll, so the cost is a blocked deploy, not an outage. Nothing goes red before the merge: a PR into `dev` runs no typecheck. The enforcer to build: a pre-push step that runs the incremental typecheck (tsgo for `apps/web`, `tsc` for `apps/api`) of each package whose files the pushed commits change. See also the 2026-11-05 entry on a scripted string edit.
