---
recorded: 2026-12-07T11:49:05Z
incident_date: 2026-12-07
---
# Run the migration lint after you merge dev into a branch cut before its migrations were re-dated: the merge keeps the old-named copies with no conflict

**Rule:** When a merged branch re-dated its migrations (new file names, the
same SQL), every branch cut from it before the re-date still holds the old
file names. A merge of dev into such a branch keeps both copies and reports no
conflict: each side added a different file. Delete the old-named SQL files and
snapshots in that merge. Then run `pnpm --filter @kortix/db lint` and check
that `git diff --name-only origin/dev -- packages/db` lists only files you
wrote, before you push.

**Trigger surface:** Merging dev into a sub-branch or a follow-up branch of a
phase branch whose migrations were re-dated before it merged (the
migration-order guard, a dev merge right before the squash-merge).

**Incident:** 2026-12-07, Config Volume Plan, near miss. The phase PR #13954
re-dated its three migrations from `20261206222950000`-`952000` to
`20261207113805000`-`807000` and squash-merged. Two follow-up branches had been
cut from the phase before the re-date. The dev merge into each kept the old and
the new files of all three migrations, with no conflict. A review of
`git diff --cached --name-only origin/dev` caught it before the commit. Pushed,
the old copies would have run their `CREATE TABLE` a second time on the next
dev migration run (`42P07`).

**Enforcement:** `packages/db/scripts/lint-migrations.ts` refuses two
migrations with one slug (`pnpm --filter @kortix/db lint`). CI runs it only in
the DB Migrations workflow, on a push to dev and on a pull request into prod,
so it goes red after the merge, not before. Run it yourself before you push.
