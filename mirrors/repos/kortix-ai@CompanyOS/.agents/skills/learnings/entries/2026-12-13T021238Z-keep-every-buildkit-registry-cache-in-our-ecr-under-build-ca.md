---
recorded: 2026-12-13T02:12:38Z
incident_date: 2026-12-13
---
# Keep every BuildKit registry cache in our ECR under BUILD_CACHE, never on Docker Hub, and export it with ignore-error=true

**Rule:** Name every `cache-from`/`cache-to` `type=registry` ref `${{ env.BUILD_CACHE && format('type=registry,ref={0}/<image>:<tag>', env.BUILD_CACHE) || '' }}`, after the `.github/actions/docker-hub-cache` step that sets BUILD_CACHE. Export with `mode=max,image-manifest=true,oci-mediatypes=true,ignore-error=true`. Add a new image or tag to `build_cache_images`/`build_cache_tags` in `infra/terraform/security-baseline/ecr-build-cache.tf` first: the lifecycle policy expires an unlisted tag 7 days after its last push. Only the images go to Docker Hub.

**Trigger surface:** a new image build job, a new cache tag or arch, a `docker buildx build --cache-to` in a script, or a change to `docker-hub-cache` or `ecr-build-cache.tf`.

**Incident:** 2026-12-13, dev deploy run 49052930230 failed in its API, gateway and frontend builds on `429 Too Many Requests` from registry-1.docker.io (5 failed and 6 cancelled of 40 dev deploys since 2026-12-11). The base images already came through ECR (2026-12-11 entry); the layer caches were still Docker Hub tags on the shared CI account, and a mode=max export sends one request per cached layer (143 for the API image). Fix: branch `ci-buildcache-ecr`.

**Enforcement:** `tests/unit/image-build-speed-workflow.test.ts` ("build caches live in our ECR, never on Docker Hub") fails on a Docker Hub cache ref, a ref not filled by BUILD_CACHE, an image or tag missing from the Terraform lists, a cache-to without the four options, or a job that names a cache without the login step. `tests/unit/docker-hub-cache-action.test.ts` drives the BUILD_CACHE export and its empty fallback. None yet: a check that the image push itself retries a Docker Hub 429.
