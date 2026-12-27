---
recorded: 2026-12-26T19:35:48Z
incident_date: 2026-12-26
---
# Let computer link use its bounded relay deadline

**Rule:** Exempt only POST `/v1/computer/link` from the generic request deadline; its tunnel RPC owns the bounded wait. Keep the daemon caller budget above the relay's RPC plus consent budget.

**Trigger surface:** Changing request deadline exemptions or computer-link relay timing.

**Incident:** On 2026-12-26 the generic 25-second deadline returned 503 before a computer relay's 30-second RPC budget (plus 20 seconds for owner consent) expired. The daemon also aborted its response wait after 15 seconds; it now allows 60 seconds.

**Enforcement:** `apps/api/src/middleware/request-deadline.test.ts` asserts the exact POST exemption and that sibling paths and GET retain the deadline. The daemon's `computer-link-request-budget.test.ts` exercises a real HTTP answer after 16 seconds.
