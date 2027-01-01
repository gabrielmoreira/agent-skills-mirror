# Make a copy, open it, bring it back

## 1. Make the copy

| Database | Command that only reads |
|---|---|
| Postgres (Neon, Render, Railway, RDS and others) | `pg_dump "$DATABASE_URL" > backup.sql` |
| Supabase | The same with the direct address from the dashboard: then `auth` comes with it. Or [their three dumps](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore): roles, schema and data |
| MySQL | `mysqldump --single-transaction your_db > backup.sql` |
| Cloudflare D1 | `npx wrangler d1 export your_db --remote --output backup.sql` |
| SQLite | `sqlite3 app.db ".backup copy.db"`. Copying a file that is in use can break it |

`pg_dump` must be as new as the server or newer. The address holds a password: keep it in a variable, never in the chat and never
in a script that is saved. The file holds everybody's data: not in the repo, not in a public folder, encrypted when it leaves
your machine.

## 2. Count what is live

Postgres, reads only. Save the answer as `counts.csv`:

```sql
select table_schema || '.' || table_name as "table",
       (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', table_schema, table_name), false, true, '')))[1]::text::bigint as rows
from information_schema.tables
where table_type = 'BASE TABLE' and table_schema not in ('pg_catalog', 'information_schema')
order by 2 desc;
```

It counts every row. On a large database run it at a quiet hour.

## 3. Open the copy

```bash
python3 scripts/backup_check.py backup.sql --live counts.csv
```

| It says | What to do |
|---|---|
| cut off | The job ran out of time, disk or connection. Look at its log, make a new one |
| not one row | Add the data. With Supabase's tool that is a second dump with `--data-only` |
| rows point to `auth.users`, which is not in the file | Dump that schema too. Without it nobody can sign in |
| live tables that are not in the file | A schema was left out |
| the newest row is from ... | It reads columns named created, inserted, updated or modified and says which one. That is what you lose. Too much: make copies more often |
| open to every visitor after a restore | A table that anybody may read by its rights. Switch on row level security in the live one today |
| tables about files | Copy the files on their own |

## 4. Bring it back, once each quarter

```bash
python3 scripts/backup_check.py backup.sql --restore
```

It needs Postgres on your machine and makes a new database with today's date in its name. It counts every table and tells you
how long it took. Write the time down: that is how long you are offline on a bad day, plus the time to find the file. It never
drops anything, so remove the copy yourself with the line it prints.

A backup file can hold commands. So the file runs as a new role without superuser rights, and `psql` never acts on a line of it.
Two limits come with that. Owners and default rights in the file are left out. A dump that needs a superuser (some extensions,
event triggers) stops with "permission denied": read that line, then restore by hand. Your own login must be allowed to make a role.

What a restore into a **new live** database can hand you besides: the default rights of the new server, which may be wider than
the ones you had. Compare rights and row level security before you send visitors there.

## 5. Know when it stops

A backup that fails is silent. Have the job send a sign after each success, and an alarm when no sign came for a day. The
date of the newest copy goes into the daily look (`references/health-and-deploy-watch.md`).
