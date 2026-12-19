---
recorded: 2026-12-19T01:52:58Z
incident_date: 2026-12-19
---
# Treat a stored failure category or message as a recorded reason before retrying a failed session start

**Rule:** A failed session start is reasonless only when its sandbox metadata has no provider text (`lastProvisioningError`/`provisioningError`), no `failureCategory` and no `errorMessage`. Check all three before you widen an automatic retry.

**Trigger surface:** Editing `transientProvisionFailure` or any classifier that decides whether `/start` retries or answers a stored failure.

**Incident:** #14790 made a failed start with no provider text retryable, to rescue 11 prod rows that v0.18.17 had closed with no reason. It also caught stored failures that carry their reason only as a category and a message. SESS-48 seeds such a capacity failure and now got "could not start … after 1 attempts" instead of the capacity answer. The v0.18.20 release gate caught it; no release shipped it. Fixed in #14804. The 15 reasonless prod rows (9 days) have none of the three fields, so they are still retried.

**Enforcement:** `apps/api/src/projects/session-open/transient-provision-retry.test.ts` "a stored failure category and message are a recorded reason: no retry", plus flow SESS-48.
