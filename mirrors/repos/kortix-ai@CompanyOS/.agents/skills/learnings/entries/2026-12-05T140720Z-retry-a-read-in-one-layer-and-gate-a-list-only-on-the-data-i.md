---
recorded: 2026-12-05T14:07:20Z
incident_date: 2026-12-05
---
# Retry a read in one layer, and gate a list only on the data it renders

**Rule:** A read retries in one layer. The SDK REST client already retries a transient GET twice, so a query over it sets `retry: false`, and so does a `fetchQuery` inside a `queryFn` (it inherits the client's default retry). A loading state waits only on the queries whose data it renders. A failed load ends in a visible retry, never in the empty state.

**Trigger surface:** Adding `retry` to a `useQuery`, calling `fetchQuery` inside a `queryFn`, or adding a query to a loading or "pending" gate.

**Incident:** 2026-12-05, KRTX-5451. The chat model picker spun until a hard refresh. `useRuntimeProviders` retried 10 times, its inner `fetchQuery` 3 times, the REST client 2 times: one failed `/model-picker` load made 132 requests over minutes, then showed "No models available". `useModelConnectionGate` also held the list on the project row and the billing account state, which no row reads.

**Enforcement:** `packages/sdk/src/react/use-runtime-sessions/providers-recovery.test.ts` (a failed load settles after 3 requests; a retry loads the catalog). `packages/ui/src/session/models/model-selector-loading.test.tsx` (a loaded catalog renders while other reads are in flight; a failure offers a retry). The model gate no longer reads any query, so the 2026-09-18 rule (never restate `enabled`) has no call site there; `entitlements-pending.test.ts` still pins that rule.
