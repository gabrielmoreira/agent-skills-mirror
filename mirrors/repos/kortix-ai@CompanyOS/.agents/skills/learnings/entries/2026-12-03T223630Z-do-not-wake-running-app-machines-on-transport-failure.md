---
recorded: 2026-12-03T22:36:30Z
incident_date: 2026-12-03
---
# Do not wake running App machines on transport failure

**Rule:** Retry replayable warm requests with bounded backoff. Enter wake recovery only after a provider confirms the machine stopped.

**Trigger surface:** Public App HTTP proxy connection failures under a first-load asset burst.

**Incident:** KRTX-5407: repeated connection failures on a running App were returned as `app_starting`. Wake recovery also cleared its activity lease.

**Enforcement:** `apps/api/src/apps/public-proxy-recovery.test.ts` proves bounded retries, no write replay, and stopped-provider recovery. `public-proxy.integration.test.ts` checks GET, HEAD and POST through the proxy adapter and preserves the running row and lease.
