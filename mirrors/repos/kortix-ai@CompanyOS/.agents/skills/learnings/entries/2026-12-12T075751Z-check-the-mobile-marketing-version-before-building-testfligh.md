---
recorded: 2026-12-12T07:57:51Z
incident_date: 2026-12-12
---
# Check the mobile marketing version before building TestFlight

**Rule:** Commit a synchronized marketing and runtime version bump with each mobile app change. Do not rely on EAS to do it; it increments only the native build number.

**Trigger surface:** Merging changes to the mobile app or configuring the TestFlight build.

**Incident:** TestFlight uploads succeeded after PRs #14214, #14183 and #14258, but all still reported 1.6.104 because the source version had not changed.

**Enforcement:** The Mobile TestFlight push workflow checks for a newer synchronized version before contacting EAS. `apps/mobile/scripts/check-testflight-version.test.ts` exercises the check against real Git history.
