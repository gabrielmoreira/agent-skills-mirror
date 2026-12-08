---
recorded: 2026-12-07T23:13:36Z
incident_date: 2026-12-07
---
# Keep red-lane fixtures aligned with shipped boundaries without weakening runtime gates

**Rule:** Reproduce a failing contract through its real caller before changing an expectation. A platform-admin proxy test that isolates MFA uses a project-shared session; account oversight does not open a private runtime. Register request-scoped timers in the existing worker guard with their lifecycle reason. Remove tests of retired providers rather than reviving them.

**Trigger surface:** Tests lane repair after a session, provider or generated-catalog change.

**Incident:** Several independent stale fixtures made the nightly lane red. One real-clock provider-delay test also failed before reaching its intended call and left pending work for the next test. Local HTTP and isolated PostgreSQL runs separated fixture drift from product failures.

**Enforcement:** `EUDB-1`, `PRX-5`, `unit-operation-catalog.test.ts`, `unit-worker-scope-wiring.test.ts`, and `integration-project-folder-follow-lease.test.ts`. These keep boundary states, MFA refusal, internal operation classification and real mount interleavings observable.
