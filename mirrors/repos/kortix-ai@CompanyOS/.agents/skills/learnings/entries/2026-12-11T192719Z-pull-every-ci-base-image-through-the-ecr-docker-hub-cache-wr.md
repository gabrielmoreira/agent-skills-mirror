---
recorded: 2026-12-11T19:27:19Z
incident_date: 2026-12-11
---
# Pull every CI base image through the ECR Docker Hub cache: write FROM ${DOCKER_HUB}/<repository>:<tag>

**Rule:** Name every base image in a Dockerfile that CI builds as `${DOCKER_HUB}/<repository>:<tag>` (official images keep `library/`), with `ARG DOCKER_HUB=docker.io` before the first `FROM` and no `# syntax=` line. Every CI build job of that Dockerfile runs `.github/actions/docker-hub-cache` before `setup-buildx-action` and passes `DOCKER_HUB=${{ env.DOCKER_HUB }}`. A bare `FROM node:22-slim` pulls from Docker Hub with the shared CI account, whose pull limit is shared by every job.

**Trigger surface:** a new `FROM` or a new Dockerfile; a new image build job; changing `.github/actions/docker-hub-cache`, `infra/terraform/security-baseline/ecr-docker-hub-cache.tf` or the `DOCKERHUB_TOKEN` in `kortix-ci-env` (rotate the cache's copy: `dotenvx-secrets` skill, `references/docker-hub-pull-cache.md`).

**Incident:** 2026-12-10/11, about 12 of 40 dev deploys failed or needed reruns: `Build API image` and `Build frontend image` got `429 Too Many Requests` on the HEAD of `library/node:22-slim` and `oven/bun:1.4.4-slim` (one run failed 3 attempts). The jobs were logged in, so the account's limit, not the anonymous one, ran out. Fix: an ECR pull-through cache of Docker Hub in eu-central-1, branch `ci-image-mirror`.

**Enforcement:** `tests/unit/image-build-speed-workflow.test.ts` ("CI image builds pull base images through the Docker Hub cache") fails on a base image without `${DOCKER_HUB}`, a `# syntax=` line, or a dev/staging build job without the cache step or the build arg. `tests/unit/docker-hub-cache-action.test.ts` drives the action's login and its docker.io fallback. None yet: a check that a new workflow building these Dockerfiles uses the cache.
