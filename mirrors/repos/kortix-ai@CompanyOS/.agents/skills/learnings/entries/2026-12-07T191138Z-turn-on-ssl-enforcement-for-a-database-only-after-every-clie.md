---
recorded: 2026-12-07T19:11:38Z
incident_date: 2026-12-07
---
# Turn on SSL enforcement for a database only after every client of it, test clients included, connects with TLS

**Rule:** Before you turn on SSL enforcement on a Supabase database (staging or
prod), find every client that connects to it. Count the API and the workers,
and also the release suite's own `pg` clients in `tests/src` and the scripts
that read `DATABASE_URL`. Give each one TLS first. A test database client
takes its `ssl` option from `dbSsl(url)` (`tests/src/fixtures/db-ssl.ts`):
plain on `localhost`/`127.0.0.1`, TLS on any other host.

**Trigger surface:** Supabase "Enforce SSL" or `ssl_enforcement` on any
environment. Also any new `new Client(…)`, `new PgClient(…)` or `new Pool(…)`
in `tests/src`, and any script or workflow step that opens `DATABASE_URL` with
`pg`, `psql` or Bun SQL.

**Incident:** 2026-12-07. The v0.18.2 release suite. Staging Postgres
refused plain connections: SSL enforcement was on. Prod's was turned on the
same morning, 06:07Z. The deployed
smoke flow SESS-31 opened its own `pg` client without `ssl` and failed with
`XX000 (ESSLREQUIRED) SSL connection is required for user: postgres`. 18
clients in `tests/src` had no `ssl` option. Only the flows tagged `deployed`
ran against staging, so one flow showed it. The fix (#13999, stage-fix
#14000) cost one release-suite cycle, about 1.5 h. No user impact.

**Enforcement:** none automated. The deployed API smoke fails with
`ESSLREQUIRED` on a client that lacks TLS. Use `dbSsl(url)` in every new test
database client.
