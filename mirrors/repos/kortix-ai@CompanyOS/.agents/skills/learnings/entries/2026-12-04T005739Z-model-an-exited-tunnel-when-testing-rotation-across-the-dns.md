---
recorded: 2026-12-04T00:57:39Z
incident_date: 2026-12-04
---
# Model an exited tunnel when testing rotation across the DNS grace period

**Rule:** Model the first tunnel as exited and its replacement as live in process-level rotation fixtures.

**Trigger surface:** Tests of the laptop tunnel watchdog and shutdown cleanup.

**Incident:** 2026-12-04, PR #13643: the DNS grace period correctly deferred probing a live tunnel. Stale fixtures waited for rotation before allowing the API to exit, so the nightly packages-rest lane timed out.

**Enforcement:** scripts/dev-local.test.mjs and scripts/dev-local-cleanup.test.mjs run the real shell process and assert rotation, callback URLs, exit codes and owned-process cleanup.
