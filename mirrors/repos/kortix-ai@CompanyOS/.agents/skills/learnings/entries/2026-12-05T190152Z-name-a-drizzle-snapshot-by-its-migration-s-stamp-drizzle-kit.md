---
recorded: 2026-12-05T19:01:52Z
incident_date: 2026-12-05
---
# Name a drizzle snapshot by its migration's stamp: drizzle-kit diffs against the snapshot that sorts last, not the newest

**Rule:** A drizzle snapshot and its `_journal.json` tag carry the stamp of
the migration file they belong to (`20261205162037_snapshot.json` for
`20261205162037000_<slug>.sql`). When you re-date a migration, re-date its
snapshot and tag too. Never give a snapshot a stamp ahead of the clock.
`pnpm migrate:generate` (drizzle-kit) diffs `kortix.ts` against the snapshot
whose FILE NAME sorts last in `packages/db/drizzle/meta/`. It does not follow
the `prevId` chain. A snapshot dated ahead hides every newer snapshot from the
generator, and the generator then proposes their DDL again.

**Trigger surface:** re-dating or renaming a migration (the migration-order
guard, a merge of dev), hand-naming a migration with a round future time, or
reading a "Schema matches migrations" failure in which the generated
`__ci_schema_sync` SQL repeats DDL that a committed migration already has.

**Incident:** 2026-12-05. #13819 named its snapshot `20261205170000`, but
generated it at 16:20 UTC, and its SQL is `20261205162037000`. #13808
generated its snapshot at 16:47 (`20261205164720`), so that snapshot sorted
before #13819's. From the #13808 merge (16:50Z), "Schema matches migrations"
failed on every push to dev. It also failed on the v0.18.0 release pull
request, the release gate. It re-proposed #13808's `browser_account_runs` DDL
(the purpose and shape checks, two nullable columns, a partial unique index).
No database was affected: every migration applied. The repair is metadata
only, so the immutability check still passes: the snapshot was renamed to
`20261205162037` and its journal tag was changed to match.

**Enforcement:** `packages/db/scripts/lint-migrations.ts` `lintSnapshotChain`.
It runs in CI as "Migration files are well-formed" and in
`pnpm --filter @kortix/db lint`. It fails when the snapshot that sorts last is
not the newest one in the `prevId` chain. It also fails when two snapshots
share a parent, which closes the TODO of the 2026-08-27 entry. Older snapshots
out of name order (07-29, 10-12, 11-06) are allowed: only the last one decides
what the generator diffs against.
