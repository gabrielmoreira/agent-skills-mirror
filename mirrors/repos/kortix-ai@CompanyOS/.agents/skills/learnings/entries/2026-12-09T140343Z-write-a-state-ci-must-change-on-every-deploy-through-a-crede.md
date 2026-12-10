---
recorded: 2026-12-09T14:03:43Z
incident_date: 2026-12-07
supersedes: 2026-12-09T132516Z-change-the-ci-caller-in-the-same-pr-that-adds-an-auth-gate-t.md
---
# Write a state CI must change on every deploy through a credential CI already holds for that environment, never through a route gated for people

**Rule:** A deploy step that changes shared state (the rollout notice) writes it with a credential the same workflow already holds for that environment (the database URL `migrate-db` reads). It never calls a route gated for people (admin TOTP, a person's token). Write it in one conditional statement that leaves state a person set alone. Prove the writer against the reader the product serves, as a process, in a DB suite. The superseded entry's other rules still hold: change the CI callers in the PR that adds an auth gate, and expire every state CI raises at read time.

**Trigger surface:** Changing `scripts/ci-rollout-notice.ts`, the `maintenance-banner-on`/`-off` jobs in `deploy-prod.yml`, the `maintenance_config` row or `MaintenanceSchema`, or adding a CI step that writes state users see.

**Incident:** 2026-12-07, v0.18.2. The CI rollout notice went through `PUT /v1/system/maintenance`, which PR #13938 gated to people who passed TOTP. The lower step got 403 (shown as web 500) and the notice stayed up ~42 h. Fixed by PR #14078: the jobs write the row with `kortix-prod-env:DATABASE_URL` under `environment: prod`, and `PROD_MAINTENANCE_TOKEN` (a platform admin's CLI token) is deleted from CI.

**Enforcement:** `apps/api/src/platform/services/integration-ci-rollout-notice.test.ts` (DB suite) runs the script as a process and reads the result through `readMaintenance`. It fails when the row key or shape drifts, when raise or lower overwrites a notice a person set, or when lower leaves the rollout notice up. `tests/unit/deploy-banner-timeouts.test.ts` fails when a banner job stops reading `kortix-prod-env:DATABASE_URL`, or names `MAINTENANCE_TOKEN` or `/api/maintenance`. Still none for the general caller rule: a new auth gate on any other route CI calls is caught only by review.
