---
recorded: 2026-12-07T23:48:30Z
incident_date: 2026-12-07
---
# Latch the provider before advancing a prompt deadline in tests

**Rule:** Hold the provider request at an explicit latch before advancing a prompt deadline. Release held work and drain its lease in finally. Rewrite obsolete provider cases against the active provider instead of deleting the contract.

**Trigger surface:** A regression covers refusal while its own mount pass remains in flight.

**Incident:** PR #14044 removed a real-clock regression because setup could exhaust its short deadline before reaching the provider. The replacement controls the deadline only after provider entry and verifies background settlement plus retry.

**Enforcement:** `integration-project-folder-follow-turn.test.ts` asserts the held own-call refusal and settlement; `session-sandbox.test.ts` covers native mixed-folder and empty plans without sync.
