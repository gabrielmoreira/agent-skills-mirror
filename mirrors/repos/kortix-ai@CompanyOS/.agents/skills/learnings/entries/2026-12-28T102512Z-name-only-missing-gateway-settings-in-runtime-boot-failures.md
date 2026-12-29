---
recorded: 2026-12-28T10:25:12Z
incident_date: 2026-12-28
---
# Name only missing gateway settings in runtime boot failures

**Rule:** When gateway resolution fails, name only absent or whitespace-only required variables; never include their values. Preserve enabled-proxy boot behavior.

**Trigger surface:** Editing pi gateway resolution or runtime boot diagnostics.

**Incident:** KRTX-5381: the boot error named both required settings even when only one was missing, hiding which boundary input failed.

**Enforcement:** `src/__tests__/pi-model-limits.test.ts` checks each missing setting, both absent, whitespace-only inputs, and proxy-only boot. `pi-harness.test.ts` checks the HTTP health `boot_error` names only the missing setting.
