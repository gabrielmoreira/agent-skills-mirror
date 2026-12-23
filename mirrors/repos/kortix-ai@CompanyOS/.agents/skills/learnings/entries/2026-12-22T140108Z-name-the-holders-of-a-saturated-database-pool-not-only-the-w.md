---
recorded: 2026-12-22T14:01:08Z
---
# Name the holders of a saturated database pool, not only the waiters: log every in-flight pool operation by route and kind when the pool fills

**Rule:** A pool-wait brownout is diagnosed from who HOLDS the connections, not from the requests that waited. Every operation that takes a connection of the API request pool registers in `apps/api/src/shared/db-holders.ts` with the work that issued it (a route template, `worker:<job>` or `background`) and its kind (`statement`, or `transaction` from BEGIN to COMMIT). When `POOL_SIZE` operations have each been in flight for 1 s, one `[db-pool] saturated` warn per 30 s per process lists them, oldest first. Start at that line: its oldest groups are the holders. Count a transaction once: what runs inside it uses its connection (`nested`). Label work by its route template, never by the request path, which carries names and link credentials. A new pool or a connection taken outside `createDb`'s hooks (`reserve()`, a raw client) must report to the same tracker, or that line cannot name it.

**Trigger surface:** Triaging API 503s at the request deadline with `db_pool_wait_suspected`; adding a database client, pool or long transaction to the API; changing `DbHooks` in `packages/db/src/client.ts`; adding a log field that names a request.

**Incident:** Requests waited for a pool connection, and no log said what held the pool (KRTX-5911).

**Enforcement:** `apps/api/src/shared/db-holders.test.ts` (healthy traffic stays silent; a saturated pool logs once per interval and names the oldest holders first; a transaction counts as one connection; a label is the route template and no part of the path), and `packages/db/src/client.test.ts` (`instrumentSql` reports what runs inside a transaction as `nested`).
