---
recorded: 2026-12-05T00:48:21Z
incident_date: 2026-12-04
---
# Dispatch a staging-only promote with the SHA staging serves, never ref=staging

**Rule:** For the staging-only path (hotfix or stage-fix), wait until `/health` on the staging API and gateway serves the new staging SHA. Then dispatch `promote.yml -f ref=<that full SHA>`. Never dispatch `-f ref=staging`, and never merge another PR into `staging` while a staging-only promote is queued. `promote.yml` reads `ref` when its plan job starts, and that job can wait minutes for a runner. The staging-only path runs no build, no deploy and no `/health` proof. A SHA that staging does not serve goes straight into the release PR.

**Trigger surface:** Dispatching `promote.yml` with a `ref` on staging's first-parent chain. Merging a stage-fix PR into `staging` while a release is in flight. Writing a script that re-promotes after a staging deploy.

**Incident:** 2026-12-04, release v0.17.1. A script dispatched a staging-only promote at 23:40:52Z, when staging served the previous stage-fix. The plan job started at 23:47:20Z, after a 6-minute runner queue. A second stage-fix had merged into `staging` at 23:42Z, so the plan resolved `staging` to that newer SHA. Its Deploy Staging run then failed: two self-hosted runners lost communication at 00:15:32Z. The release suite tested a SHA that staging never served. The deployed API smoke waited its 15 minutes and failed with `staging SHA mismatch`. Cost: one release-suite run, about 40 minutes.

**Enforcement:** none yet. The enforcer to build: the staging-only path in `promote.yml` runs the same 8-read `/health` proof on `source_sha` before it opens or updates the release PR. Until then, the `kortix-release` skill (Steps 3 and 4) prescribes `ref=<sha>`.
