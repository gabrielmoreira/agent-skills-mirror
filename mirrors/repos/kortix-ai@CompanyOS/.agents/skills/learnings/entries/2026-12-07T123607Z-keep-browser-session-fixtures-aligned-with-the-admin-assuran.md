---
recorded: 2026-12-07T12:36:07Z
incident_date: 2026-12-07
---
# Keep browser-session fixtures aligned with the admin assurance gate

**Rule:** Authenticate operator HTTP fixtures with a live signed browser session at aal2. Keep PAT refusals as negative cases.

**Trigger surface:** A platform-admin route gains an assurance requirement, or its integration fixtures change.

**Incident:** 2026-12-07: four integration suites used operator PATs after the admin gate required browser MFA. All failed before reaching their handlers.

**Enforcement:** The config-import, config-volume-flag-flip, feature-flag-toggle and restricted-models HTTP integration suites use the shared browser-session fixture and assert real database effects.
