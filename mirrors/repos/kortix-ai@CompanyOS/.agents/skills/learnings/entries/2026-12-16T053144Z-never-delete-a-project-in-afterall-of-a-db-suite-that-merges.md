---
recorded: 2026-12-16T05:31:44Z
incident_date: 2026-12-16
---
# Never delete a project in afterAll of a DB suite that merges or reverts: the sync the merge starts still writes its rows

**Rule:** In a DB suite that merges or reverts a change request, do not delete the project or account rows in `afterAll`. Each DB suite runs against its own database (`pnpm test -- --db-only`), so the row cleanup adds nothing. Remove only files and git directories.

**Trigger surface:** Writing or editing `afterAll` in an `apps/api/src/__tests__/integration-*` suite that calls a change request `merge` or `revert` route.

**Incident:** 2026-12-16, release v0.18.16 (PR #14628): all 4 tests of `integration-change-request-revert-checks-http` passed. Then `afterAll` deleted the project while the connector manifest sync that the revert started was writing `connector_sync_fences`. Postgres aborted the delete (`40P01 deadlock detected`), the `core-db-12` lane went red, and the gate needed a rerun. The same race hit `integration-change-request-revert-http` and `helpers/automerge-world.ts` on 2026-12-04; 4 more suites still had it. PR #14632 removed the row cleanup from all 5.

**Enforcement:** none yet: a unit test that fails when an `afterAll` in a suite that posts to `/merge` or `/revert` deletes from `projects` or `accounts`.
