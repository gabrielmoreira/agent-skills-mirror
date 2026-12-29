---
recorded: 2026-12-28T02:28:41Z
incident_date: 2026-12-28
---
# Read workspace setup for a platform agent without compiling it from the workspace manifest

**Rule:** Use `observeWorkspaceManifest` to read workspace setup for a platform-defined agent. Do not select or compile that agent from a workspace manifest that does not declare it.

**Trigger surface:** Building the My Kortix sandbox environment from the workspace's default environment.

**Incident:** Selected-agent compilation produced an undeclared-agent warning after observing the workspace manifest. The platform config remained valid, but the workspace read was incorrectly reported as failed.

**Enforcement:** `unit-session-runtime-guards.test.ts`, “My Kortix reads the workspace without compiling an undeclared agent”, exercises the environment builder and verifies default setup is retained without the warning.
