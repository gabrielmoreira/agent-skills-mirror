---
recorded: 2026-12-18T20:28:16Z
incident_date: 2026-12-18
---
# Retain credential state when a request becomes a long-lived reader

**Rule:** Carry the credential row reference, not its secret, into a long-lived reader. Recheck its current validity as well as the actor's permissions before reading another page.

**Trigger surface:** Replacing authenticated polling with a persistent event stream.

**Incident:** PR #14771 needed a second credential check when its event tails became persistent. An actor identity alone does not preserve the authentication checks each polling request performed.

**Enforcement:** `apps/api/src/events/integration-event-client-tail.test.ts` exercises the public scoped SDK through HTTP and PostgreSQL for active credentials and credential-state changes.
