---
recorded: 2026-12-18T17:35:41Z
incident_date: 2026-12-18
---
# Advance filtered event tails on the server without disclosing scan cursors

**Rule:** Keep raw scan progress on the server. Resume clients only with a delivered event cursor; never replace partial scan progress with the current head.

**Trigger surface:** Following an audience-filtered journal through CLI or SDK tails.

**Incident:** KRTX-5826. A full hidden page returned no visible cursor, so polling tails repeated the same request and never reached later authorized rows.

**Enforcement:** `apps/api/src/events/integration-event-client-tail.test.ts` exercises authenticated CLI and SDK delivery, hidden-page controls, late commits and revocation. `packages/sdk/src/core/rest/projects-client/events-tail.test.ts` checks filters, reconnect, cancellation and old-server refusal.
