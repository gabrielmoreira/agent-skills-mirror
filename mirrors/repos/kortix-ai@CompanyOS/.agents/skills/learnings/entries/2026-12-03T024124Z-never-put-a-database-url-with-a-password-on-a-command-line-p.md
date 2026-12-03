---
recorded: 2026-12-03T02:41:24Z
incident_date: 2026-12-03
---
# Never put a database URL with a password on a command line; pass it to psql through libpq env vars

**Rule:** A script that runs `psql` (or `pg_dump`) with a connection string that holds a password parses it and passes it as `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` and `PGSSLMODE` in the child's environment. The argument list never holds the URL. On a non-zero exit, report the tool's stderr, never the exception object: Python's `CalledProcessError` text repeats the full argument list, and `ps` shows it to every user on the host.

**Trigger surface:** Writing a one-off script, an SSM command or an agent helper that connects to a Supabase or Postgres database read from a secret blob (`DATABASE_URL`, a copy job's config secret).

**Incident:** 2026-12-03, near miss, no outside exposure. During the Frankfurt move, a storage copy check ran `subprocess.check_output(["psql", <url>, ...])`. A SQL error raised `CalledProcessError`, and its traceback printed the production database URL with its password into the agent's session log. The database accepts connections from any address, so the password is rotated at the region switch.

**Enforcement:** none yet: no gate reads a session log or a scratch script. The enforcer to build is a shared `psql` wrapper for agent scripts that takes the URL from the environment and redacts it from every error.
