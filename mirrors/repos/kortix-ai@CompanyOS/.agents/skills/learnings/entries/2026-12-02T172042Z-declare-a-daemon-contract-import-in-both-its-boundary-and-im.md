---
recorded: 2026-12-02T17:20:42Z
incident_date: 2026-12-02
---
# Declare a daemon contract import in both its boundary and image fingerprint

**Rule:** A new kortixd import from a shared contract must be allowed for its owning service in `eslint.config.mjs` and listed in `KORTIXD_SHARED_SOURCES`. Allow only the module the service needs; keep unrelated contracts forbidden.

**Trigger surface:** Adding a cross-package import to a standalone daemon service.

**Incident:** 2026-12-02, KRTX-5289. The secret env-value guard worked at runtime, but its service dependency and image fingerprint were not declared. Both daemon architecture and shared-source checks failed in the trunk Tests lane. The narrow declaration restores these checks without changing secret delivery.

**Enforcement:** `src/__tests__/shared-sources.test.ts`, `src/__tests__/architecture-boundaries.test.ts`, and the allow/deny probes in `scripts/check-architecture.mjs` under `apps/kortix-sandbox-agent-server`.
