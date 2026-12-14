---
recorded: 2026-12-13T12:22:46Z
incident_date: 2026-12-13
---
# Push dev images to ECR; write the Docker Hub dev tags only from a copy no deploy waits for

**Rule:** Dev build jobs push `dev-<sha8>` and `dev-latest` to `${DEV_IMAGES}/<image>` in ECR (`infra/terraform/security-baseline/ecr-dev-images.tf`), log in with `docker-hub-cache` `require-login: 'true'`, and make no Docker Hub request. Dev ECS runs the ECR image. Write `kortix/kortix-<image>:dev*` only through `.github/actions/docker-hub-copy`, in a `docker-hub-copy-*` job with `continue-on-error: true` that no job needs, or in a `continue-on-error: true` step. Name a new dev repository in `dev_image_repositories` first. This amends the 2026-12-13T021238Z entry: its cache rule stands, but "only the images go to Docker Hub" no longer holds for dev. Staging, prod and self-host release images stay on Docker Hub.

**Trigger surface:** a new dev image or tag, a change to a dev build, deploy or promote job in `deploy-dev.yml`, or to `docker-hub-cache`, `docker-hub-copy` or `ecr-dev-images.tf`.

**Incident:** 2026-12-13, 5 of the last 6 failed dev deploys (runs 49046065403, 49046916950, 49048123802, 49052930230, 49056024441) failed on `429 Too Many Requests` from registry-1.docker.io while they pushed the dev images. Base images and layer caches had already left Docker Hub. Fix: branch `ci-dev-images-ecr`.

**Enforcement:** `tests/unit/image-build-speed-workflow.test.ts` ("dev images live in our ECR") fails on a build that names `kortix/kortix-*`, a Docker Hub write outside docker-hub-copy or without continue-on-error, a job that needs a copy or promote job, a deploy that does not roll the build output, or an ECR repository or tag missing from Terraform. `tests/unit/docker-hub-copy-action.test.ts` drives the 4 attempts 60/120/240 s apart and the warning. `tests/unit/docker-hub-cache-action.test.ts` drives `require-login`.
