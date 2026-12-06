---
recorded: 2026-12-05T16:00:16Z
incident_date: 2026-12-05
---
# Treat a database credential failure as transient: retry audit writes on 28P01, never dead-letter them

**Rule:** A database error that describes the connection or the credentials (class 08,
57P0x, 28P01, 28000) is backpressure, not a bad row: requeue the audit batch. Dead-letter
only errors that describe the data. Before rotating the database password, confirm that
`isAuditContentionError` covers 28P01.

**Trigger surface:** Rotating `DATABASE_URL` or the Supabase database password; adding a
SQLSTATE to `AUDIT_CONTENTION_SQLSTATES` (`apps/api/src/shared/error-cause.ts`).

**Incident:** 2026-12-05, a planned prod database password rotation. The old API tasks
kept running on the old secret for 107 s while new tasks started; every audit flush failed
with 28P01 and the queue dead-lettered 2,446 events (the prod audit log has a gap from
15:53:31Z to 15:55:18Z).

**Enforcement:** `apps/api/src/shared/error-chain.test.ts` ("each classifier still retries
exactly its own codes") lists 28P01 and 28000 as audit contention.
