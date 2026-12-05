---
recorded: 2026-12-04T14:27:09Z
incident_date: 2026-12-04
---
# Stamp a new migration from date -u, never local time: a future stamp on dev blocks every other migration until that hour

**Rule:** Take a migration's 17-digit stamp from `date -u +%Y%m%d%H%M%S000` (UTC), never from a local clock or a round hour you pick, and check before the merge that no stamp in the PR is later than the current UTC time. When `dev` already holds a future stamp, do not date your migration after it: that stacks another future file. Wait until that hour passes, then take a fresh `date -u` stamp. This is the second break of the 2026-11-24 rule ("Never date a migration in the future"), and the first that reached `dev`.

**Trigger surface:** Naming a migration by hand, or writing a `.concurrent.ts` pair, in a time zone ahead of UTC. A branch whose new migration fails `check-migration-order.sh` with "sorts before origin/dev's newest" when that newest stamp is later than now.

**Incident:** 2026-12-04, PR #13708 added `20261204190000000`, `…0100` and `…0200` (19:00 UTC); its merge commit reads 19:31 +05:30 (14:01 UTC), so the stamps follow a local clock. Until 19:00 UTC, `lint-migrations` and `check-migration-order` refuse every other branch's new migration, and their advice (a fresh `date -u` stamp) cannot pass. Two config-volume branches held their migrations until 19:00 UTC. No deploy broke: the pre-merge order check caught each later migration.

**Enforcement:** none yet: `packages/db/scripts/lint-migrations.ts` should refuse a migration that is not on `origin/dev` when its stamp is later than the current UTC time plus 10 minutes. Stamps already applied on `dev` must not fail the lint, so check only new files.
