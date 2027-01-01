---
recorded: 2026-12-31T08:37:23Z
incident_date: 2026-12-31
---
# Keep sandbox secret egress separate from secret-management writes

**Rule:** Admit authorized broker and relay traffic from a separate workspace budget, before forwarding. Do not classify these requests as secret writes because their outer method is POST.

**Trigger surface:** Changes to workspace secret rate limiting, the buffered broker, or the streaming relay.

**Incident:** Authorized sandbox traffic consumed the secret-management budget. The exhausted workspace then could not sync its secrets.

**Enforcement:** `unit-project-secret-broker-route`, `unit-project-secret-relay-route`, and `shared/rate-limit.test.ts` check the admission and write budgets. `egress-shim/shim.test.ts` checks that the guest sees the 429 and retry delay.
