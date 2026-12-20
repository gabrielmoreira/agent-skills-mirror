---
recorded: 2026-12-19T18:08:48Z
incident_date: 2026-12-19
---
# Preserve trusted adapter validation when refreshing long-lived readers

**Rule:** Revalidate a persistent reader with its authenticated adapter's existing credential semantics. Derive the adapter distinction only from server-owned context, never a request header.

**Trigger surface:** Refreshing credentials after an HTTP or trusted in-process call becomes a live stream.

**Incident:** PR #14771 refreshed every account token with the ordinary HTTP validator. Approved in-process calls could list events but their tails closed without delivering queued events.

**Enforcement:** `apps/api/src/events/integration-event-client-tail.test.ts` exercises public scoped SDK tails through `runInProcess`, including current credential and membership checks and ordinary HTTP refusal controls.
