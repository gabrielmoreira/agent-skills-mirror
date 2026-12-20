---
recorded: 2026-12-19T15:25:31Z
incident_date: 2026-12-19
---
# Bind long-lived service-account readers to the presented bearer

**Rule:** Retain only the presented bearer fingerprints. Before another page, check the credential binding, expiry, issued state and active identity against its current row.

**Trigger surface:** A direct service-account request becomes a persistent reader.

**Incident:** PR #14771 needed direct bearer validation in addition to the reader's IAM checks. Identity permission alone did not represent the presented credential's current state.

**Enforcement:** `apps/api/src/events/integration-event-client-tail.test.ts` exercises active and changed direct credentials through the public scoped SDK, assembled HTTP API and local PostgreSQL.
