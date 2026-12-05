---
recorded: 2026-12-04T04:43:57Z
incident_date: 2026-12-04
---
# Before fixing a red lane, diff dev past the lane's SHA and read every package's summary

**Rule:** Before fixing a red contract lane, list `git log <lane SHA>..origin/dev` and rerun the red files on the dev HEAD: another session may have fixed them. In a multi-package lane log, read the failure summary of every package, not the first one.

**Trigger surface:** Fixing contract-lane or release-suite reds before a promote.

**Incident:** 2026-12-04, v0.17.0 pre-promote. Four agents were sent to fix lane reds of `0a34cbfb48`; #13643, merged 13 min after that SHA, had already fixed 3 of 4 clusters, and #13646 and #13643 both added the same 17 audit labels (17 duplicate object keys on dev until #13647). Later, a `packages-rest` lane was read only for its `apps/web` summary; 10 `packages/ui` failures in the same log were missed and surfaced on the next run.

**Enforcement:** None automated. `scripts/pre-promote-tripwires.sh` runs on the dev HEAD and the contract lanes print one summary per package; grep every `tests failed:` and `Failed$` line.
