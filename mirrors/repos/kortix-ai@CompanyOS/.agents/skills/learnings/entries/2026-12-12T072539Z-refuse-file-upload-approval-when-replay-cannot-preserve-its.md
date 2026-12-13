---
recorded: 2026-12-12T07:25:39Z
incident_date: 2026-12-12
---
# Refuse file upload approval when replay cannot preserve its body

**Rule:** Check the actual replay transport before offering approval for a file upload. Refuse unsupported replay before creating a held call. Preserve direct uploads without storing their bytes for approval.

**Trigger surface:** A JSON tool adapter fronts an HTTP file upload.

**Incident:** PR #14346 adds explicit upload replay refusals and authentic HTTP regressions. Body-less operations are not automatically uploads: keep legitimate parameter-only calls working.

**Enforcement:** `integration-authorization-http-matrix-apps-drive-upload.test.ts` and `integration-authorization-http-matrix-sessions-attachment-upload.test.ts` assert exact direct bytes and unchanged held, approval and storage state after refusal. The dictation fixture protects its existing refusal.
