# Migration gate

A migration moves from "written" to "ready for a human to apply" only after every step below.

1. **Number.** The folder was listed and the number is free. No applied migration was edited.
2. **Shape.** Header comment with goal, dependencies, re-runnable or not and data effect. RLS, grants and policies in
   the same file as any new table.
3. **Proof.** Run on a throwaway Postgres. The proof asserts results: cross-tenant reads, privileges per role and,
   for racing functions, one effect under two sessions.
4. **Rollback.** A rollback file exists. Apply, roll back, schema diff equals zero. Data lost on rollback is stated.
5. **Apply sheet.** Read-only checks first with expected answers, then one command, then checks after.
6. **Independent review.** Required for policies, grants, money or count functions and personal data.
7. **Code compatibility.** The code that ships before the apply works with the old schema. The code that ships after
   works with the new one. If one release must serve both, it feature-detects.
8. **Order.** The merge note says which comes first. Either apply then deploy, or deploy then apply.

## Backlog view (weekly)

| Number | Name | Written | Proven | Reviewed | Applied (staging) | Applied (production) |
|--------|------|---------|--------|----------|-------------------|----------------------|

A migration that has sat proven but unapplied for two weeks is a risk. Raise it.

## Moving a database (region or provider)

- Gate each step. Never skip ahead.
- Restore into the target. Diff the schema-only dumps to zero lines.
- Check grants match the source, not the platform defaults.
- Turn off anything in the copy that calls out (webhooks, triggers with URLs) so the copy cannot act on production.
- Spot-check row counts and sample rows. Then plan the cut-over window with a rollback.
