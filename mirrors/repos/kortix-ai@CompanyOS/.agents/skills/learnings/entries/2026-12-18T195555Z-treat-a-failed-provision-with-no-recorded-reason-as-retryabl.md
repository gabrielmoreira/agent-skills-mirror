---
recorded: 2026-12-18T19:55:55Z
incident_date: 2026-12-18
---
# Treat a failed provision with no recorded reason as retryable

**Rule:** A provision that failed before any box existed and recorded no reason is retryable. `/start` retries it with the bounded backoff (`TRANSIENT_PROVISION_MAX_RETRIES`). Only a recorded, classified reason can make a failure terminal. Every path that closes a row as failed still records its cause.

**Trigger surface:** `transientProvisionFailure` in `projects/session-open/session-open-provision.ts`, and any new `transitionSandbox('failProvisioning', …)` call.

**Incident:** 2026-12-18, prod, read-only. v0.18.17 closed a failed configuration read (an agent removed from `kortix.yaml`, among others) with no metadata. 11 rows in 7 days had status `error`, no box and no reason. `/start` classified each as permanent and replayed the generic provider message until someone pressed Restart. v0.18.18 records the reason (#14711, #14723); #14790 retries the rows that have none.

**Enforcement:** `apps/api/src/projects/session-open/transient-provision-retry.test.ts` ("a failed provision with no recorded reason is retried, not terminal").
