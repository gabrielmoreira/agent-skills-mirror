---
recorded: 2026-12-13T12:22:48Z
incident_date: 2026-12-13
---
# Never rerun an old deploy run; every Deploy Dev job refuses a commit older than the one dev serves

**Rule:** Never `gh run rerun` an old Deploy Dev run: dispatch a new deploy at dev HEAD. A rerun re-runs only the failed jobs and their dependents, with the old commit; the jobs that passed (Detect changes included) do not run again. So every Deploy Dev job that changes dev runs `.github/actions/refuse-older-commit` itself, before any credential or write, and both dev Terraform roots run it through `terraform-apply.yml` `refuse_older_commit`. The check fails when the run's commit is a strict ancestor of a commit a dev `/health` serves. An unreadable `/health` is a warning. Roll dev back with a revert (kortix-rollback skill, section 8); `allow_older` is for a `dev` branch moved back on purpose.

**Trigger surface:** rerunning any deploy run, adding a job to `deploy-dev.yml`, or changing `refuse-older-commit` or `terraform-apply.yml`.

**Incident:** 2026-12-13, near miss. `gh run rerun --failed` on run 49056024441 (a83dee87) sat queued ~10 h. When it ran at ~11:50Z, dev served 9855db8c, one commit newer. It applied both dev Terraform roots, rolled the gateway and the worker, started the frontend and API rolls, built sandbox images, and moved the Docker Hub dev tags, all from the older commit, before it was cancelled. Afterwards the API, web and gateway `/health` served a83dee87. Fix: branch `ci-dev-images-ecr`.

**Enforcement:** `tests/unit/deploy-dev-older-commit-guard.test.ts` fails when a job that is not on the read-only list lacks the guard or runs it after its first login or write, when `allow_older` is missing or defaults to true, when a dev Terraform root skips the guard or `terraform-apply.yml` runs it after the credentials, when the rollback skill loses section 8, and on any change to the guard's decisions (strict ancestor refuses, unreadable health and GitHub errors warn, one comparison per served commit).
