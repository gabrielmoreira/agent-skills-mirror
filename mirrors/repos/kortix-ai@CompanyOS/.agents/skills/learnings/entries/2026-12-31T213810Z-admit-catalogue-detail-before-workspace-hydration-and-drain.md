---
recorded: 2026-12-31T21:38:10Z
incident_date: 2026-12-31
---
# Admit catalogue detail before workspace hydration and drain started reads

**Rule:** Bound catalogue-detail reads after authentication and before workspace resolution. Both URL aliases and HEAD share one replica-total permit with zero waiters. Keep every authorization check. Drain started sibling reads before releasing on error; an ingress deadline does not cancel downstream work. Authentication's own reads remain outside this bound.

**Trigger surface:** Connector discovery-detail routes, their mount order, and parallel authorization or installed-profile reads.

**Incident:** KRTX-6393 follows the detail flag-read reduction. A synthetic locked-profile regression at the earlier merge still occupies every request-pool slot without admission.

**Enforcement:** `apps/api/src/__tests__/integration-connector-discovery-admission.test.ts` exercises the assembled app over local HTTP with isolated PostgreSQL: pool and workspace barriers, shared aliases/HEAD, principal separation, failure draining, ingress expiry, unrelated reads and CLI busy refusal. Shared permit/drain tests cover lazy-query execution and recovery.
