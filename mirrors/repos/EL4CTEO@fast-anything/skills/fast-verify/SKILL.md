---
name: fast-verify
description: Audit a Fast Anything result, verify a trial in a private copy, check a Git regression or pull request, and handle authorized application or rollback.
---

# Verify the requested change

Use [Git and PR review](references/pull-requests.md) for revisions. For trials reuse the session or match it via `fast_status` with `{"action":"history","compact":true}`. Substitute actual IDs.

## Choose a path

- **Review only.** Start with `fast_status` and `{"session":"s1","compact":true}`. Read the diff with `{"action":"diff","session":"s1","attempt":"a1","compact":true}`. For missing detail request saved status with `compact:false`. Use the [evidence checklist](references/evidence.md). Run no workload.
- **Verify an edit.** Only run trusted code with disposable data. Copies can affect external systems. With a diagnosis and original source text, send fast_verify with session, whole:true, edits and remaining budget in seconds. Omit attempt and build. For an existing draft use session and attempt without whole. Omit edits if already staged. For missingEdit, read the named draft first.
- **Build the workload.** Configure [checks].build in fast.toml. The workload should run the project-relative output from a directory excluded from snapshots. Scan again after configuring the build and use the new session. The fast_verify build field belongs to an existing port attempt.
- **Budget.** Leave runs unset for adaptive timing. Check verificationBudget.minimumSeconds after diagnosis. If budget.minimumSeconds on verification exceeds the remaining time, keep the staged edits and resume with the same IDs and a larger budget. A supervised comparison can omit budget. For stronger proof use `confirm:true` with explicit IDs or a new whole edit. Allow two comparisons. Confirmation stays mandatory for the session.
- **Deliver on request.** Recheck the reviewed diff and current winner. Pin both in `fast_apply`, e.g. `{"session":"s1","attempt":"a1"}`. Check rebuild instructions. For an authorized rollback or interrupted delivery, call `fast_undo` with the exact session. Preserve newer edits on conflicts.

Report the requested attempt's verdict, scope, behavior checks, before/after, uncertainty and current winner separately. A `keep` from another trial cannot validate this one. Missing evidence, a stale draft, or an unfinished confirmation blocks delivery. Follow `actions[coach.next]` only when present and authorized.
