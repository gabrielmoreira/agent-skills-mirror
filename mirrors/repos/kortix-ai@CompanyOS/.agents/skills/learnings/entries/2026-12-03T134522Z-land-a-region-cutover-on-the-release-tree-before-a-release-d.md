---
recorded: 2026-12-03T13:45:22Z
incident_date: 2026-12-03
---
# Land a region cutover on the release tree before a release deploys; a deploy from a tree without it rolls the old region

**Rule:** When an environment moves region by hand, its deploy workflow, router config and Terraform root change in a PR. Before the move, check every open release PR and staging candidate for that PR's merge commit. If one lacks it, promote again before that release merges, or hold the merge. After the move, deploy-prod, rollback-prod and deploy-staging run only from trees that contain the cutover.

**Trigger surface:** A manual region switch, a router `ACTIVE_BACKEND` change, or a change of the ECS env name in `deploy-*.yml`, while a release PR into `prod` is open.

**Incident:** 2026-12-03, v0.16.11. Prod moved to Frankfurt at 04:25Z (PR #13550). The release PR, built from a staging tree without #13550, merged at 05:31Z. Its Deploy Prod rolled the London cluster, redeployed the prod router with `ACTIVE_BACKEND = "ecs-fargate"`, and applied the London Terraform root, which pointed the London origin name back at London. Prod API traffic ran in London against the Frankfurt database from ~05:49Z to 12:10Z: slower, no data split. The gateway stayed in Frankfurt, so the version check failed and the prod web deploy was skipped.

**Enforcement:** none yet. The enforcer to build: a Deploy Prod preflight that reads the live router's `ACTIVE_BACKEND` and fails when it differs from the region the workflow rolls.
