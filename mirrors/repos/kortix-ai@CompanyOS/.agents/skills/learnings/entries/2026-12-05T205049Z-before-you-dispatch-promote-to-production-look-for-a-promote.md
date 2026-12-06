---
recorded: 2026-12-05T20:50:49Z
incident_date: 2026-12-05
---
# Before you dispatch Promote to Production, look for a promote run in progress or queued and an open release PR; one session owns a release, so send your commits to that session instead of dispatching again.

**Rule:** One session owns one release. Before you dispatch `promote.yml`, run both commands. A promote run in progress or queued, or an open release PR into `prod`, means a release is in flight. Send your commits to the session that owns it (they merge to `dev` first) and let that session dispatch. Do not dispatch a second time.
`gh run list --repo kortix-ai/CompanyOS --workflow promote.yml --limit 5 --json status,conclusion,headSha,createdAt`
`gh pr list --repo kortix-ai/CompanyOS --base prod --state open --json number,headRefName,updatedAt`

**Trigger surface:** Dispatching or re-dispatching `promote.yml`. Several agent sessions working on one repository on one machine.

**Incident:** 2026-12-05, about 16:46 UTC. One session got approval to promote `dev` because it needed a fix that had merged to `dev`. A second session was already preparing the same release from `dev` HEAD and was about to dispatch. `promote.yml` uses `concurrency: { group: promote, cancel-in-progress: false }`: a second dispatch waits, then runs a full re-promote. The re-promote cancels the gate run of the release PR's older head. A duplicate costs about 1 h (one release suite) and a second staging roll. It did not happen: the first session checked, found the release work, and messaged the owner. The owner included the commit and dispatched once.

**Enforcement:** none yet. Build it in `promote.yml`'s plan step: refuse a dispatch whose `ref` resolves to a commit that the open release PR's head already contains while that PR's gate run is in progress. Add an explicit override input. The refusal message names the run that owns the release.
