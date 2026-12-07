---
recorded: 2026-12-06T18:24:57Z
incident_date: 2026-12-06
---
# Read large toolkit schemas from the paginated catalog instead of preloading every tool

**Rule:** When a direct-tools session exceeds the provider preload cap, retry with an empty preload and page through the public tool catalog. Preserve the toolkit, account and auth config.

**Trigger surface:** Creating or resuming Composio sessions and syncing connector schemas.

**Incident:** 2026-12-06: the direct-tools preset implicitly requested every tool. A toolkit with more than 1000 tools refused session creation.

**Enforcement:** `apps/api/src/connectors/composio.test.ts`: oversized catalog pagination, resumed sessions, bound execution accounts and repeated cursors.
