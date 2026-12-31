# Backups and restore tests

## What a backup plan must say
- What runs, how often and where the copy goes (off the primary provider).
- What it covers and what it does not (for example the database but not file storage).
- How it is encrypted, and who holds the key to read it.
- How a failure is noticed: a failure alert plus a dead-man check that fires when no success arrives on time.

## When the dead-man check fires
1. Look at the job's last run log. Print no secret.
2. Likely causes, in order: an expired credential, a changed connection string, a full disk on the runner, a tool
   version change.
3. Fix with a change card. Run the job once by hand and confirm the success signal.

## The restore test
- **Verify only** (each run): check the backup's signature or checksum before anything else.
- **Full test** (quarterly, and after any change to the job): restore into a scratch project, compare every table's
  row count with the backup's manifest and delete the scratch project the same day.

## The privilege gate on restore
A restore into a fresh database can hand back default privileges that production removed.
1. Lift the empty target's default grants first.
2. Re-create any triggers that live outside the dumped schemas.
3. Pass the gate: a zero-line schema diff against production and equal privilege spot checks on both sides.
Run all three inside the restore's transaction and roll the whole restore back on any extra privilege.
