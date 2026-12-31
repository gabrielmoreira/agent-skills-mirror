---
recorded: 2026-12-30T05:31:45Z
incident_date: 2026-12-29
---
# Do not adopt a removed box when settling a deleted session create

**Rule:** Archive a deleted session after removing a late provider create without writing that create's external identity or URL onto the sandbox row. Another create may have already established an immutable identity there.

**Trigger surface:** `settleSandboxStoppedDuringCreate` in `platform/services/session-sandbox.ts`.

**Incident:** On 2026-12-29 staging, a restart overlapped initial provisioning and deletion. The late create tried to replace the archived row's identity after removing its own box, and the database refused the update.

**Enforcement:** `session-sandbox.test.ts` drives deletion during provider creation and asserts removal, archival without identity adoption, no running transition, and no compute metering.
