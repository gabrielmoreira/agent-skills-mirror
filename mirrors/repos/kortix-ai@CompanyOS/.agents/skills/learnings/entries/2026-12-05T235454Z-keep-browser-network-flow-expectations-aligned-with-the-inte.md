---
recorded: 2026-12-05T23:54:54Z
incident_date: 2026-12-05
---
# Keep browser network flow expectations aligned with the intentional default and test explicit overrides

**Rule:** When intentionally changing session browser network defaults, update SBR-1 and its natural-language contract in the same change. Exercise both the default and explicit direct/automatic overrides through HTTP read-back.

**Trigger surface:** Changing SESSION_BROWSER_DEFAULTS or workspace browser-default persistence.

**Incident:** 2026-12-05, PR #13826 intentionally selected automatic networking. SBR-1 still expected the direct network, so the core-flows lane failed despite the new browser behavior working.

**Enforcement:** `pnpm test -- --id SBR-1` checks the HTTP default and persisted direct/automatic overrides; the Tests core-flows lane runs it on the trunk.
