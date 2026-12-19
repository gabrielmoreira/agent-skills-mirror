---
recorded: 2026-12-18T19:55:55Z
incident_date: 2026-12-18
---
# Move a box create to a fresh idempotency key when the provider says the key was used

**Rule:** A box create whose Idempotency-Key the provider already used with another body (Platinum `422 idempotency_key_reused`) moves to the next attempt's key and creates again. Never retry the same key: it fails the same way every time.

**Trigger surface:** Any path that inserts a fresh `session_sandboxes` row for a session that had a box before (restart, recover, a failed-provision reclaim), and any change to `buildIdempotencyKey` or `platinumCreateAttempt` in `providers/platinum.ts` and `platform/services/session-sandbox.ts`.

**Incident:** 2026-12-18, dev, while verifying #14723. A session continued on a new computer and then restarted got a fresh row that counted creates from 1 again. The key matched the first box's key with a new body. Platinum answered 422, the internal retry sent the same key twice more, and the session failed with "The sandbox provider could not start this session". Every Retry failed. Fixed in #14728, shipped in v0.18.18. Earlier releases had the same gap.

**Enforcement:** `apps/api/src/platform/services/session-sandbox.test.ts` ("a create key Platinum already used for another body moves to the next attempt and boots"); `isStaleCreateKey` in `sandbox-init-state.ts` fails the internal retry fast.
