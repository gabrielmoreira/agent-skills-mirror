---
recorded: 2026-12-07T15:13:18Z
incident_date: 2026-12-07
---
# Run a production database probe only with its error stream captured and replaced by a sanitized line

**Rule:** Send `psql`'s stderr to a variable, never to the terminal, on every probe of a deployed database. On failure, print one line that names the class (`authentication failed`, `timeout`, `connection refused`). Filtering only the lines that contain a URL is not enough: a failed connection prints `connection to server at "<host>" (<address>)` with no URL in it.

**Trigger surface:** A read-only aggregate against prod or staging (the migration cost pass, a release check, an incident count), with `dotenvx run -f apps/api/.env.<env> -- psql "$DATABASE_URL"`.

**Incident:** 2026-12-07, a read-only count for a migration's cost. The `DATABASE_URL` in `apps/api/.env.prod` predates the 2026-12-05 rotation (entry `2026-12-06T203926Z`), so authentication failed. The probe's filter dropped only URL lines, and psql's error printed the prod database host and address into the local tool transcript. Nothing left the machine. It repeats entry `2026-09-26T155756Z`, whose enforcement is a procedure only.

**Enforcement:** None yet. The enforcer to build: one script for deployed-database aggregates. It reads the URL in memory, sets `default_transaction_read_only=on` and a statement timeout, prints only the query's rows, and maps any error to its class. A test then runs it against an unreachable host and asserts that no host or address reaches stdout or stderr.
