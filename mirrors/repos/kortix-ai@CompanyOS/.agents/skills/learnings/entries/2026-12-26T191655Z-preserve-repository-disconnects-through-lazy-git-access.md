---
recorded: 2026-12-26T19:16:55Z
incident_date: 2026-12-26
---
# Preserve repository disconnects through lazy Git access

**Rule:** Rethrow typed repository disconnects through lazy auth resolution; maintenance defers them without recording deletion.

**Trigger surface:** Resolving lazy Git credentials or collecting expired session branches.

**Incident:** 2026-12-26: a known GitHub App uninstall was caught twice and replaced by anonymous Git access, generating terminal-prompts-disabled errors during branch cleanup.

**Enforcement:** `branches-delete-auth.test.ts` preserves the typed exception; `e2e-project-maintenance.test.ts` verifies deferral, reconnection retry, and genuine-error reporting.
