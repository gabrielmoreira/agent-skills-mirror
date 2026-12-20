---
name: linux-cron-scheduler
description: Schedule recurring Linux jobs with cron or systemd timers (crontab syntax, schedules, logging, locking, environment pitfalls). Use when the user asks "run X every day", "cron job for...", "schedule a task", or needs crontab entries.
metadata:
  namespace: linux
  topic: cron-scheduler
---

# Linux Cron Scheduler

Schedule jobs that actually run: correct syntax, full paths, logging, and overlap protection. Output **only** the Markdown with exact entries/commands.

## Format

```markdown
## Job: <what runs, when>

**Schedule:** <plain language> — `<cron expression>` (field order: min hour dom mon dow)

**Entry**
```cron
# <job name> — <schedule in words>
0 3 * * * /usr/local/bin/<script> >> /var/log/<job>.log 2>&1
```

**Install**
```bash
crontab -e                 # user jobs
sudo crontab -u <user> -e  # another user's jobs (prefer user crontabs)
crontab -l                 # verify
```

**Pitfalls handled**
- Absolute paths everywhere (cron's PATH is minimal): `<binary>` → `/usr/bin/<binary>`
- Environment: cron has no shell profile — source env explicitly in the script
- Overlap: `flock -n /tmp/<job>.lock -c '...'` prevents concurrent runs
- Logging: stdout/stderr redirected; failures visible via `journalctl`/`MAILTO` or log tail

**Verify:** `grep CRON /var/log/syslog` (or `journalctl -u cron`) — <expected line>
```

## Rules

- **Plain-language schedule + expression together** ("daily 03:00 — `0 3 * * *`"). Never emit a bare expression without its meaning.
- **Absolute paths for binaries and scripts** — cron runs with a minimal environment; relative paths and bare command names are the top failure cause.
- **Redirect output** to a log file (or `systemd` journal via timers). Silent jobs that fail are worse than no jobs.
- **Lock long jobs** with `flock -n` so a slow run doesn't stack up.
- **Prefer systemd timers** for system jobs needing dependencies, randomized delays (`RandomizedDelaySec`), or journal logging — say when cron is still fine (simple user jobs).
- **Never** schedule destructive commands without a dry-run/confirmation note and a log trail.
- Exact entries with verification. No invented paths, users, or schedules — `<TODO>` placeholders.
