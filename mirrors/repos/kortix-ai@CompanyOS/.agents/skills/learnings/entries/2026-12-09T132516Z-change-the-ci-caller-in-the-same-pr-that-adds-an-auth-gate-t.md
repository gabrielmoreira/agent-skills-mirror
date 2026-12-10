---
recorded: 2026-12-09T13:25:16Z
incident_date: 2026-12-07
---
# Change the CI caller in the same PR that adds an auth gate to an endpoint CI writes, and give every state CI raises a read-time expiry so a failed lower step cannot keep it up

**Rule:** When a PR adds an auth gate (MFA level, role, token kind) to an endpoint, grep `.github/workflows/` and `scripts/` for its callers and change them in the same PR. A deploy raises with the old API and lowers with the new one. Every state CI raises for all users (the rollout notice) also expires at read time, so one failed lower step cannot keep it up.

**Trigger surface:** Adding or tightening a check on `PUT /v1/system/maintenance` or any route a workflow calls with a CI token. Changing `scripts/ci-maintenance-banner.sh` or the Deploy Prod banner jobs.

**Incident:** 2026-12-07, v0.18.2 (Deploy Prod run 47899337626). The raise at 19:16Z reached the old API. The lower at 19:33Z reached the new API, which PR #13938 had made refuse every token without TOTP (`403 admin_mfa_required`). The web route turned the refusal into HTTP 500, the step was `continue-on-error`, and the run looked green. Every prod user saw the red "Release in progress" notice for ~42 h, until an admin set it to Off on 2026-12-09 13:20Z.

**Enforcement:** Read-time expiry: PR #14036, `packages/shared/src/rollout-notice.test.ts`, `apps/api/src/platform/services/maintenance-setting.test.ts`, and `tests/unit/deploy-banner-timeouts.test.ts` (fails when the 3 h lifetime drops below Deploy Prod's raise-to-lower job budget). None yet for the caller rule: KRTX-5520 (a CI credential past the TOTP gate, or drop the CI notice) must add a test that a CI token can still write the maintenance state.
