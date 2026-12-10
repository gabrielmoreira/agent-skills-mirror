---
recorded: 2026-12-09T23:45:22Z
incident_date: 2026-12-09
---
# Re-run a failed Promote to resume it; a re-run promotes its dispatch commit, never a newer dev

**Rule:** A workflow that promotes a branch resolves it to the dispatch commit
(`github.sha`), not to the branch's current tip. A re-run keeps `github.sha`,
so it resumes the promotion its first attempt merged. Retry every Docker Hub
call in a deploy step: a logged-in runner still gets `429`.

**Trigger surface:** Re-running a failed `promote.yml` run. Editing its plan
step, or any registry call in `deploy-staging.yml` or `deploy-prod.yml`.

**Incident:** 2026-12-09, v0.18.3. Promote merged the `dev` commit into
`staging`, then the staging build failed on a font download timeout. The re-run read
`origin/dev` again. `dev` had one new docs commit, so the re-run merged a
second candidate into `staging` instead of resuming. Its Deploy Staging then
failed 3 times on a Docker Hub `429` in an unretried image check. A stage-fix
(#14094 of #14093) and a third build followed. About 1.5 h lost, no user impact.

**Enforcement:** `tests/unit/promote-plan-resume.test.ts` runs the plan step
on a fixture repo: a re-run after `dev` moved must resume the first merge.
#14093 retries the image checks 4 times, 30/60/120 s apart.
