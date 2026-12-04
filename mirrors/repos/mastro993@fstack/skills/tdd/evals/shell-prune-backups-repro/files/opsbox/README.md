# opsbox

Shell scripts we run from cron on the backup host.

- `scripts/prune-backups.sh DIR [KEEP]`: keeps the KEEP newest backups in DIR (default 7) and deletes
  the older ones. Backups are named `backup-YYYY-MM-DD.tar.gz`, so the date in the name orders them.
