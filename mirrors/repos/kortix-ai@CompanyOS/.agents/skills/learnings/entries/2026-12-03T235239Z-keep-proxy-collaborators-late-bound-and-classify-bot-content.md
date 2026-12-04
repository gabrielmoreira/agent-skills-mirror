---
recorded: 2026-12-03T23:52:39Z
incident_date: 2026-12-03
---
# Keep proxy collaborators late-bound and classify Bot content copies

**Rule:** Keep mocked proxy collaborators late-bound; classify every new session content copy in the retention purge.

**Trigger surface:** Extracting proxy collaborators or adding Bot session tables.

**Incident:** 2026-12-03, KRTX-5408: nightly Tests failed independently in proxy binding, Bot retention and workspace twins. No single runtime rollback fixes all three.

**Enforcement:** e2e-preview-proxy.test.ts, integration-session-log-purge.test.ts and workspaces-twin-foreign-keys.integration.test.ts.
