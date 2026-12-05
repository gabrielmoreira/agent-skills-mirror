---
recorded: 2026-12-04T17:39:10Z
incident_date: 2026-12-04
supersedes: 2026-12-04T142709Z-stamp-a-new-migration-from-date-u-never-local-time-a-future.md
---
# Date a migration from UTC (`date -u` or `pnpm migrate:create`), never from local time

**Rule:** Stamp a migration file from UTC: `date -u +%Y%m%d%H%M%S000` or `pnpm migrate:create` (it stamps in UTC). Never use local time. A timestamp ahead of UTC makes every later migration sort before it, so none can merge until that time. When `dev` already holds a future stamp, do not date your migration after it: that stacks another future file. Wait until that hour passes, then take a fresh `date -u` stamp.

**Trigger surface:** Naming or renaming a file under `packages/db/migrations/`, by hand or from an editor or tool that reads the local clock.

**Incident:** 2026-12-04. PR #13708 merged into `dev` at 14:01 UTC with 3 migrations stamped `20261204190000000` to `…200`: local time (UTC+05:30), about 5 h ahead. `check-migration-order.sh` advised "rename to a fresh `date -u` timestamp", which still sorted before them. 2 open PRs held their pushes until 19:00 UTC. No migration merged in that window and no deploy stopped. Without the order guard, a migration merged then would have sorted before applied ones, and checkOrder would have stopped every dev deploy at migrate.

**Enforcement:** The earlier entry named `lint-migrations.ts` as the enforcer to build. This entry replaces that with `scripts/check-migration-order.sh`, which runs at push and before the merge, and refuses a new migration (not already on `origin/dev`) whose timestamp is more than 10 minutes ahead of the current UTC time. It names the file and how far ahead it is. While `dev`'s newest stamp is ahead of UTC, its order message says to wait until that time, not to re-stamp (`.githooks/pre-push`, or `sh scripts/check-migration-order.sh --pr <n>`). Test: `tests/unit/migration-order-guard.test.ts` ("timestamp ahead of UTC"), which overrides "now" with `MIGRATION_ORDER_NOW`.
