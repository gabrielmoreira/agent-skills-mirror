---
recorded: 2026-12-11T16:29:43Z
incident_date: 2026-12-11
---
# Rerun a deploy that failed on a Docker Hub 429 after the pull limit resets; never rebuild or re-push for it

**Rule:** A `429 toomanyrequests` from `registry-1.docker.io` in a deploy is the shared Docker Hub account's pull limit, not a missing image. Wait for the window to reset, then `gh run rerun <id> --failed`. The images already exist: never rebuild, re-push or retag by hand. Every Docker Hub call in a deploy step retries 30/60/120 s.

**Trigger surface:** a failed Deploy Staging or Deploy Prod run (`Resolve staging ref`, `Assert staging images exist`, the `:staging`/`:prod` retag), or adding a `docker buildx imagetools` call to a workflow.

**Incident:** 2026-12-11, v0.18.7 stage-fixes: two staging deploys in a row failed on Docker Hub 429 ("pull rate limit for Docker Personal"). One rolled ECS and failed its `:staging` retag; the next failed its image check after 4 tries. A rerun of the failed jobs about 10 min later passed. Cost: ~25 min on the release.

**Enforcement:** partial. `deploy-prod.yml` and, since this entry, the `deploy-staging.yml` retag wrap Docker Hub calls in the `hub()` 30/60/120 s retry. None yet: a unit test that fails on a bare `docker buildx imagetools` call in a deploy workflow.
