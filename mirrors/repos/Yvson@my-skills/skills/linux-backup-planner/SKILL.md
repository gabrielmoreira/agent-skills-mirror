---
name: linux-backup-planner
description: Plan and implement Linux backups (rsync/restic/Borg/tar, 3-2-1 rule, schedules, restore testing, verification). Use when the user asks "backup my files/server", "set up rsync backup", "backup strategy", or needs a restore-tested backup plan.
metadata:
  namespace: linux
  topic: backup-planner
---

# Linux Backup Planner

A backup you have not restored is a hope, not a backup. Plan for restore first. Output **only** the Markdown plan with exact commands.

## Format

```markdown
## Backup plan: <what> — <where>

**Rule:** 3-2-1 — 3 copies, 2 media, 1 offsite. **RPO:** <max data loss accepted> · **RTO:** <max restore time>

**What to back up**
- <path/data> — <why> · <size estimate or `<TODO: measure with du -sh>`>

**Tool:** <rsync (simple mirror) | restic/Borg (versioned+encrypted) | tar (archives)> — <one-line why>

**Commands**
```bash
# rsync example (mirror to external/offsite)
rsync -aHAX --info=progress2 --delete-delay /srv/data/ /backup/data/

# restic example (versioned, encrypted)
restic -r /backup/repo init        # once
restic -r /backup/repo backup /srv/data
restic -r /backup/repo forget --keep-daily 7 --keep-weekly 4 --prune
```

**Schedule:** <cron/systemd timer entry, §linux-cron-scheduler>

**Restore test (monthly, mandatory)**
```bash
restic -r /backup/repo restore latest --target /tmp/restore-test
# verify: diff/file counts + open the restored app/data
```

**Verify backup job:** <log line / `restic snapshots` output to check>
```

## Rules

- **Restore-tested or it doesn't count:** every plan includes a restore procedure and a scheduled restore test with an observable check.
- **3-2-1 + RPO/RTO stated up front.** Ask/assume explicitly; `<TODO>` when the user hasn't decided — never silently pick retention.
- **Tool by need:** rsync for simple mirrors, restic/Borg for versioned/encrypted/deduped, tar for archives. State the trade-off in one line.
- **Exclude the noise:** caches, `/proc`, `/sys`, temp dirs excluded explicitly (`--exclude`), never backed up by accident.
- **Encrypt offsite/cloud targets** and keep keys separate from the backup. Never print passwords/keys in commands or logs.
- **Retention + prune** defined (keep-daily/weekly/monthly) so backups don't fill the target disk.
- Exact commands with verification. No invented paths, sizes, or schedules.
