---
recorded: 2026-12-24T13:59:29Z
incident_date: 2026-12-23
---
# Log a state that heals itself as information, and name the storage code in every line that warns

**Rule:** An alarm counts warn and error lines, so a state that the next tick, pass or retry repairs is `logger.info`. It becomes a warning when it lasts (an attempt count or a time), and an error nobody expected warns at once. Every line that warns names the code of its cause: `failureText(error)` where the message may be logged, `failureNames(error)` where it may hold a credential (`apps/api/src/shared/error-cause.ts`). Never log a Drizzle error's own message: it is the statement with its values.

**Trigger surface:** Adding a `logger.warn` or `logger.error` in `drives/`, `config-releases/`, `projects/repo-sync/` or the config volume code, or a 503 the caller retries.

**Incident:** 2026-12-23, prod, the first days of a workspace on the config volume. The GitHub sync warned each time agents wrote during a pass, often enough to fire an alarm once, and nothing was lost. In the same days a file read answered 503 and a mount pass failed, and neither line named the storage code, so the cause could not be read from the logs.

**Enforcement:** `src/projects/repo-sync/tick.test.ts` (levels per attempt), `src/shared/error-cause.test.ts` (the statement never reaches a line), `src/__tests__/unit-http-error-disclosure.test.ts` (a refusal's line carries `code`). None yet for a new line at the wrong level: a review reads it against the table in `work/config-volume/watch.md`.
