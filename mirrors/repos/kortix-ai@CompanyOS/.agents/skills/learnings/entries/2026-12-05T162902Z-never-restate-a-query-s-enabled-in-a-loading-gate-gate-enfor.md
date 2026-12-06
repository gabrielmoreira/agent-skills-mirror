---
recorded: 2026-12-05T16:29:02Z
incident_date: 2026-12-05
supersedes: 2026-09-18T065617Z-a-disabled-react-query-is-ispending-forever-never-restate-it.md
---
# Never restate a query's enabled in a loading gate (gate enforcer retired)

**Rule:** Unchanged: a disabled react-query is `isPending` forever. A loading
gate reads `isLoading` (`isPending && fetchStatus === 'fetching'`), never
`isPending` plus a hand-copied `enabled`.

**Trigger surface:** Reading `.isPending` from a `useQuery` whose `enabled` is
conditional, or adding a query to a loading gate.

**Incident:** Not an incident. PR #13809 (KRTX-5451) made the composer model
gate read no query at all, so `resolveEntitlementsPending` lost its last
caller. KRTX-5452 deleted it and its unit test, the old enforcer.

**Enforcement:** Partial. `packages/ui/src/session/models/model-selector-loading.test.tsx`
pins the rendered picker: other reads fetching, settled, disabled or paused
offline never hold a loaded catalog. `packages/sdk/src/react/use-model-access.test.ts`
pins the SDK case (disabled reports settled with zero fetches). Nothing lints
the general pattern repo-wide.
