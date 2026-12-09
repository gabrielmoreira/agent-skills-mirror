---
recorded: 2026-12-08T10:51:51Z
incident_date: 2026-12-07
---
# Retry only the exact pooler authentication-query timeout before client SQL executes

**Rule:** Retry the exact XX000 `(EAUTHQUERY) auth_query secret check timed out` startup failure once through the existing connection retry. Never retry arbitrary XX000 errors or transactions: their statements may already have executed.

**Trigger surface:** Changing postgres.js connection retry or diagnosing Drizzle `Failed query` errors.

**Incident:** 2026-12-07, API 0.18.1: pooler authentication timed out before three unrelated SELECTs. The connection retry recognized only CONNECT_TIMEOUT, so every waiting statement failed instead of making one fresh connection attempt.

**Enforcement:** `packages/db/src/client.test.ts` checks recovery, bounded failure, negative SQLSTATE/message matches, values-shaped rows, and a real postgres.js connection receiving a PostgreSQL startup ErrorResponse.
