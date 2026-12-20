---
recorded: 2026-12-19T15:31:24Z
incident_date: 2026-12-19
---
# Merge dev into a branch cut before today and typecheck the result right before you merge it: two fixes of one bug merge with no conflict and break the build

**Rule:** Right before you squash-merge a branch that `dev` has moved past,
merge `origin/dev` into it locally and run the typecheck of every package it
touches on the result. Search `dev` for the same change first: when someone
already landed the fix, close the pull request. "MERGEABLE" only says the text
does not conflict. It never says the result compiles.

**Trigger surface:** Merging a pull request that sat open while `dev` moved,
above all a one-line fix that another session or agent may also have picked up.

**Incident:** 2026-12-19, dev. Two pull requests fixed one hook-order bug in the
account hub. Each added `const router = useUiRouter()` above the early return,
at different lines. The first landed on 2026-12-18. The second was opened seven
minutes before that, stayed open for a day, and merged with no conflict. The
file then declared `router` twice (`TS2451`). The next dev deploy failed in
"Typecheck the deploy tree" and "Build frontend image", and skipped the API and
gateway rollouts of an unrelated fix. #14813 removed the second line about 15
minutes after the break. Production was not affected.

**Enforcement:** the dev deploy's "Typecheck the deploy tree" job stops the
rollout. None yet before the merge: a pull request into `dev` runs no typecheck
of the merged tree.
