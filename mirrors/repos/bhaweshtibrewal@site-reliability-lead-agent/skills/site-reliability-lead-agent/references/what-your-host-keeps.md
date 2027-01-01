# What your host really keeps

Most founders think their host has a backup. Often it has one for the paid plan only. Read on 31 December 2026 from each
host's own page. Plans change: open the link before you rely on it.

| Host | Smallest plan | Paid plans | What catches people |
|---|---|---|---|
| [Supabase](https://supabase.com/docs/guides/platform/backups) | Free: none to restore from. They "recommend that Free Plan projects regularly export their data" | Pro: daily, last 7 days. Team: 14. Enterprise: up to 30 | Files in Storage are never in it. Restoring takes the project offline. A `supabase db dump` of your own [leaves out](https://supabase.com/docs/reference/cli/supabase-db-dump) the `auth` schema and, unless told otherwise, all rows |
| [Neon](https://neon.com/docs/introduction/plans#history-window) | Free: back to any moment of the last 6 hours, up to 1 GB of changes | Launch: 1 day, can be set to 7. Scale: 1 day, can be set to 30 | A mistake of yesterday is gone on Free. The longer window has to be switched on |
| [Render Postgres](https://render.com/docs/postgresql-backups) | Free database: no recovery, and it [expires 30 days](https://render.com/docs/free) after it was made | Hobby: last 3 days. Pro or higher: 7 | Going from 3 to 7 days starts counting at the upgrade |
| [Railway](https://docs.railway.com/volumes/backups) | Nothing runs until you set a schedule | On Pro, databases from their templates start with one | Daily copies are kept 6 days, weekly 27, monthly 89. A database made before Pro stays without |
| [Cloudflare D1](https://developers.cloudflare.com/d1/reference/time-travel/) | Free: any minute of the last 7 days | Paid: 30 days | Lives with the database. No copy elsewhere |
| [Turso](https://docs.turso.tech/features/point-in-time-recovery) | Free: 24 hours | 10, 30 or 90 days by plan | A deleted database comes back on paid plans only, up to 5 days |
| [Prisma Postgres](https://www.prisma.io/docs/postgres/database/backups) | The page names no backups for Free | Starter and Pro: 7 days. Business: 30 | Made only on days when something happened |
| [MongoDB Atlas](https://www.mongodb.com/docs/atlas/backup/cloud-backup/free-cluster-backup/) | Free: none unless you switch on a paid extra (preview, up to 3 dollars a month): last 4 days | From M10: yes, by its own schedule | The extra may not show up for you yet |
| [Firestore](https://firebase.google.com/docs/firestore/backups) | none | Blaze plan: when you make a schedule. [Back to any moment](https://firebase.google.com/docs/firestore/pitr) of 7 days: when you switch it on | Both are off until you turn them on |
| [Convex](https://docs.convex.dev/database/backup-restore) | by hand, kept 7 days | Pro: scheduled. Daily ones kept 7 days, weekly 14 | Download one now and then |
| [Heroku Postgres](https://devcenter.heroku.com/articles/heroku-postgres-backups) | when you schedule it | daily ones kept 7 days | Not on by itself |
| [Amazon RDS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_WorkingWithAutomatedBackups.BackupRetention.html) | 7 days when made in the console, 1 day when made by a program | up to 35 | 0 switches it off |
| [Fly.io volumes](https://docs.fly.io/volumes/snapshots) | daily snapshots, 5 days | can be set to 60 | Not enough alone, they say: use "other methods" too |

Not confirmed: Upstash (off until you switch it on, the plan it needs is not on that page), PlanetScale (every 12 hours, how long
they are kept we did not find), Vercel, Netlify and Hetzner.

## What the table means for you

- **A window is not a backup of last month.** You notice some mistakes late. Keep one copy of your own each week.
- **The same account is one lock.** A stolen password or an unpaid bill takes database and backups together. Your own copy
  lives somewhere else.
- **A copy nobody opened is a guess.** `scripts/backup_check.py` on it today, one real restore each quarter
  (`references/restore-test.md`).
