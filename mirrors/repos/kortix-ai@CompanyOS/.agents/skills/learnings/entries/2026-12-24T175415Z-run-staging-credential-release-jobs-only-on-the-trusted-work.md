---
recorded: 2026-12-24T17:54:15Z
incident_date: 2026-12-24
---
# Run staging-credential release jobs only on the trusted workflow_dispatch path, never on a pull request

**Rule:** A `pull_request` run executes the pull request tree, so it must hold no staging credential. Keep the `aws-env` staging reads, `id-token: write` and the deployed smoke, browser shards and account sweeps on the write-access `workflow_dispatch` path. Pull-request jobs run only the secret-free checks (contract lanes, crypto guard, gate aggregator).

**Trigger surface:** Editing `tests-release.yml`, a release workflow job that reads `kortix-staging-env`, or a staging-credential job's trigger or permission.

**Incident:** KRTX-6028 (2026-12-24). `tests-release.yml` exported staging database, Supabase, Stripe and CI secrets into jobs that also checked out and ran the pull request tree on `pull_request` into `prod`.

**Enforcement:** `tests/unit/release-workflow-secrets.test.ts` — credential jobs must be `workflow_dispatch` only, no `pull_request`-reachable job may carry an OIDC token or staging blob, and the release gate accepts skipped credential jobs only on `pull_request`.
