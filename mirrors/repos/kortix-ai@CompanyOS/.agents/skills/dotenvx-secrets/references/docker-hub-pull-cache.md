# Docker Hub pull-through cache: the credential runbook

CI image builds pull their base images (`library/node`, `library/golang`,
`oven/bun`, `moby/buildkit`) through an ECR pull-through cache of Docker Hub,
not from Docker Hub. The shared CI Docker Hub account ran out of pulls on
2026-12-10/11 (`429 Too Many Requests`), and about 12 of 40 dev deploys failed
or needed reruns. ECR now asks Docker Hub for a tag at most once every 24 h.

| Part | Where |
|---|---|
| Rule, repository template, region `eu-central-1`, prefix `docker-hub` | `infra/terraform/security-baseline/ecr-docker-hub-cache.tf` |
| Pull permission of `kortix-gha-ecs-deploy` (`docker-hub-cache-pull`) | `infra/terraform/security-baseline/iam-gha-ecs-deploy.tf` |
| ECR login in the build jobs, `DOCKER_HUB` export, fallback to docker.io | `.github/actions/docker-hub-cache/` |
| `ARG DOCKER_HUB=docker.io` and every `FROM ${DOCKER_HUB}/...` | `apps/api/Dockerfile`, `apps/llm-gateway/Dockerfile`, `apps/web/Dockerfile` |
| Build jobs that use it | `build-api`, `build-gateway`, `build-frontend` in `deploy-dev.yml` and `build-staging.yml` |
| Layer caches of those jobs (`BUILD_CACHE`), their lifecycle policy, `build-cache-push-pull` | `infra/terraform/security-baseline/ecr-build-cache.tf`, `iam-gha-ecs-deploy.tf` |
| Dev images `kortix-dev/{api,frontend,gateway}`, their lifecycle policy, `dev-images-push-pull` | `infra/terraform/security-baseline/ecr-dev-images.tf`, `iam-gha-ecs-deploy.tf` |
| Non-blocking copy of the dev images to Docker Hub | `.github/actions/docker-hub-copy/`, the `docker-hub-copy-*` and `promote-dev-channel-*` jobs in `deploy-dev.yml` |

The same ECR login serves the layer caches. The action also exports
`BUILD_CACHE=<registry>/kortix-buildcache`, and each build reads and writes
`${BUILD_CACHE}/<image>:<tag>`: tag `dev` in `deploy-dev.yml`, `staging-amd64`
and `staging-arm64` in `build-staging.yml`. `ci.yml` `self-host-schema-non-pr`
reads `api:dev`. The caches moved on 2026-12-13: a
mode=max export sent one Docker Hub request per layer (143 for the API image),
and dev deploy run 49052930230 failed on 429 in three build jobs. The
lifecycle policy keeps each listed tag and expires every other cache image 7
days after its push. A new cache tag goes into `build_cache_tags` first
(`tests/unit/image-build-speed-workflow.test.ts` enforces it).

## Dev images

Staging, prod and self-host release images stay on Docker Hub. Dev images do
not. On 2026-12-13, 5 of 6 failed dev deploys failed on `429 Too Many
Requests` while they pushed `kortix/kortix-<image>:dev-<sha8>`. Since then:

- `build-api`, `build-gateway` and `build-frontend` in `deploy-dev.yml` push
  `dev-<sha8>` and `dev-latest` to
  `935064898258.dkr.ecr.eu-central-1.amazonaws.com/kortix-dev/<image>` (the
  workflow's `DEV_IMAGES`). They log in with `require-login: 'true'`, so an
  ECR refusal fails the build instead of falling back to Docker Hub. The build
  jobs make no Docker Hub request.
- Dev ECS (API, worker, gateway, web) runs the ECR image. The execution roles
  pull with `AmazonECSTaskExecutionRolePolicy`. The web service in us-east-2
  pulls across regions.
- `promote-dev-channel-<image>` moves the ECR `:dev` tag after the deploy is
  verified. `build-frontend` carries static files from the ECR `:dev` and
  `:dev-latest`.
- `docker-hub-copy-<image>` copies the ECR image by digest to Docker Hub
  `kortix/kortix-<image>:dev-<sha8>` and `:dev-latest`, and
  `promote-dev-channel-<image>` copies it to `:dev`. Self-hosters
  (`kortix self-host --version dev` or `dev-<sha8>`) and the weekly Trivy scan
  in `security-scan.yml` read these tags. A copy tries 4 times, 60, 120 and
  240 s apart, then ends with the warning `Docker Hub copy failed`. No deploy
  or verify job waits for it, and the deploy stays green.
- To repair a Docker Hub tag by hand, run the command in the warning:
  `docker buildx imagetools create --tag kortix/kortix-<image>:<tag>
  <ECR image>@<digest>`, logged in to ECR and Docker Hub.
- The lifecycle policy keeps `dev`, `dev-latest`, the newest 50 `dev-*` images
  and the newest 150 cosign `sha256-*` artifacts per repository, and expires
  untagged images after 1 day. Check it:
  `aws ecr describe-images --region eu-central-1 --repository-name kortix-dev/api`.

## The secret

- Name `ecr-pullthroughcache/docker-hub`, region `eu-central-1`, encrypted with
  the default `aws/secretsmanager` key. ECR requires all three: the name
  prefix, the region of the cache, and no customer managed key.
- Value: JSON `{"username": "...", "accessToken": "..."}`.
- Today it holds a copy of the CI Docker Hub login: `DOCKERHUB_USERNAME` and
  `DOCKERHUB_TOKEN` in `kortix-ci-env` (us-east-2). A read-only Docker Hub
  access token of the same account is better: it cannot push. Put one in with
  "Rotate" below when a person creates it.
- Terraform reads the secret's ARN only. The drift role denies
  `secretsmanager:GetSecretValue`, so no secret value may enter a Terraform
  plan or state. The secret is created and changed here, outside Terraform.

## 1. Create the secret: once, before the first apply

Terraform Apply Global applies `security-baseline` on every push to `dev` that
touches it. Its plan fails while the secret is missing, and then every other
`security-baseline` change waits too. Create the secret before the merge.

Run in bash, as one script. No value reaches the terminal, a pipe, or the
repository (learnings: never pass a secret read through a pipe in zsh):

```bash
bash <<'EOF'
set -euo pipefail
umask 077
d="$(mktemp -d)"
trap 'rm -rf "$d"' EXIT
aws secretsmanager get-secret-value --region us-east-2 --secret-id kortix-ci-env \
  --query SecretString --output text >"$d/ci.json"
jq '{username: .DOCKERHUB_USERNAME, accessToken: .DOCKERHUB_TOKEN}' "$d/ci.json" >"$d/cache.json"
aws secretsmanager create-secret --region eu-central-1 \
  --name ecr-pullthroughcache/docker-hub \
  --description "Docker Hub login of the ECR pull-through cache (CI base images)" \
  --secret-string "file://$d/cache.json" --query ARN --output text
EOF
```

The output is the secret's ARN and nothing else.

## 2. Check the rule after the apply

```bash
aws ecr describe-pull-through-cache-rules --region eu-central-1
aws ecr validate-pull-through-cache-rule --region eu-central-1 --ecr-repository-prefix docker-hub
```

The second command signs in to Docker Hub with the secret. It must answer
`"isValid": true`. A `failure` text names what is wrong.

## 3. Prove the cache serves Docker Hub's exact images

For each base image, the digest through the cache equals Docker Hub's:

```bash
r=935064898258.dkr.ecr.eu-central-1.amazonaws.com
aws ecr get-login-password --region eu-central-1 | docker login --username AWS --password-stdin "$r"
for img in library/node:22-slim library/golang:1.26-bookworm oven/bun:1.4.4-slim moby/buildkit:buildx-stable-1; do
  hub="$(docker buildx imagetools inspect "docker.io/$img" --format '{{json .Manifest}}' | jq -r .digest)"
  ecr="$(docker buildx imagetools inspect "$r/docker-hub/$img" --format '{{json .Manifest}}' | jq -r .digest)"
  [ "$hub" = "$ecr" ] && echo "SAME $img $hub" || echo "DIFFERENT $img hub=$hub ecr=$ecr"
done
```

A tag that Docker Hub moved in the last 24 h can show DIFFERENT until ECR
checks it again. Run it again the next day before you call it a defect.

## 4. Rotate

When `DOCKERHUB_TOKEN` in `kortix-ci-env` changes, or a person creates a
read-only token for the cache, write the new value and check it. Same script as
step 1, with the last command replaced by:

```bash
aws secretsmanager put-secret-value --region eu-central-1 \
  --secret-id ecr-pullthroughcache/docker-hub \
  --secret-string "file://$d/cache.json" --query VersionId --output text
```

Then run step 2. When Docker Hub refuses the old token, ECR still serves the
images it has cached, but a new tag fails to pull until the secret is current.

## What a build log shows

- `DOCKER_HUB=<account>.dkr.ecr.eu-central-1.amazonaws.com/docker-hub: base
  images come from the ECR pull-through cache of Docker Hub.` The cache is in
  use. The build's `load metadata for` lines name the ECR registry.
- `::warning title=Docker Hub cache not used::` STS, ECR or `docker login`
  refused. The job built from Docker Hub, with the old 429 risk. The warning
  text names the refusal. Before the first apply, `AccessDenied` on
  `GetAuthorizationToken` is expected.
- A failure in `load metadata for <account>.dkr.ecr...`: the login worked, but
  the cache could not serve the image. Run step 2.
- `importing cache manifest from <account>.dkr.ecr.../kortix-buildcache/<image>:<tag>`
  followed by `ERROR: failed to configure registry cache importer: ... not found`:
  the cache tag does not exist yet. The build runs cold and does not fail. The
  first build of each tag after the move is cold.
- `exporting cache to registry` followed by `ERROR: error writing layer blob`:
  ECR refused the cache export (repository missing before the Terraform apply,
  or no push permission). `ignore-error=true` keeps the build green; the next
  build is cold. Check the repositories:
  `aws ecr describe-images --region eu-central-1 --repository-name kortix-buildcache/api`.

## Limits

- A cached tag follows Docker Hub with a delay of up to 24 h. To take a new
  upstream image at once, delete the cached tag
  (`aws ecr batch-delete-image --region eu-central-1 --repository-name
  docker-hub/<repository> --image-ids imageTag=<tag>`); the next pull fetches it
  again.
- Two other builds of these Dockerfiles do not use the cache, and pull from
  Docker Hub without a login (the per-IP limit, not the account limit):
  - `deploy-preview.yml` builds pull request code. Its build jobs get no OIDC
    token by design (`tests/unit/aws-env-action.test.ts`).
  - `ci.yml` `self-host-schema` (the release pull request into `prod`). Its
    compose stack pulls more Docker Hub images than the build, and the PR job
    has no OIDC token, so it reads only the runner cache. The weekly
    `self-host-schema-non-pr` job logs in to ECR only to read the `api:dev`
    layer cache.
