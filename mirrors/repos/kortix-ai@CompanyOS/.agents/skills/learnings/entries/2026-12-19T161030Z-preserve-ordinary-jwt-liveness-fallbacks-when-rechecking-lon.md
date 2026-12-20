---
recorded: 2026-12-19T16:10:30Z
incident_date: 2026-12-19
---
# Preserve ordinary JWT liveness fallbacks when rechecking long-lived readers

**Rule:** Reuse ordinary JWT liveness checks at the HTTP boundary, including the GoTrue fallback for valid legacy tokens without a session claim. Pass only the fresh verdict into the reader; retain no bearer in reader state.

**Trigger surface:** Revalidating browser authentication while streaming additional pages.

**Incident:** PR #14771 initially required a session claim even though ordinary authentication supports legacy tokens without one. Their list requests succeeded while live tails repeatedly closed without delivering authorized events.

**Enforcement:** `apps/api/src/events/integration-event-client-tail.test.ts` checks public scoped SDK delivery across hidden pages for live legacy tokens, plus changed liveness, unavailable validation, wrong identity and expiry boundaries.
