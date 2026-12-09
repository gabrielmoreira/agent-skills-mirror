---
recorded: 2026-12-08T15:16:38Z
incident_date: 2026-12-05
---
# Answer a refused database connection with a typed 503, never an opaque 500

**Rule:** When the database refuses a new connection (28P01, 28000, 57P03, 08001, 08004, `ECONNREFUSED`, `CONNECT_TIMEOUT`, or the pooler's XX000 `(ECIRCUITBREAKER)` / `(EAUTHQUERY)` startup refusal), no statement ran: the API answers `503` with `code: 'database_unavailable'` and `Retry-After`, and the web client does not report that typed 503. A connection lost mid-statement stays a 500: the statement may have run. Add a code to `CONNECTION_REFUSED_CODES` (`apps/api/src/shared/database-errors.ts`) only when the database refuses before any client SQL runs.

**Trigger surface:** Changing the global error handler (`apps/api/src/http-errors.ts`), the database error classifiers, or `handleApiError` (`packages/ui/src/internal/lib/error-handler.tsx`).

**Incident:** 2026-12-05, a database credential change (entry `2026-12-06T203926Z`). While the database refused new connections, every API request answered an opaque `500 Internal server error`, each open web page reported every failed request to the frontend error tracker, and the toast said the team had been notified. KRTX-5538.

**Enforcement:** `apps/api/src/__tests__/unit-database-unavailable.test.ts` (each refusal answers the typed 503; mid-statement and data errors stay 500) and `packages/ui/src/internal/lib/error-handler-deploy.test.ts` (a `database_unavailable` 503 toasts and is not captured).
