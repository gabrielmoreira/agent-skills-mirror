# Run Flywheel in one container

Pull the all-in-one image from GitHub Container Registry. Development builds use `next`. Stable releases use `latest`. Pin a version tag or digest for repeatable deployments.

**Use a dedicated volume for Flywheel.** Docker reuses an existing volume with the same name. Keep the standalone Hindsight memory server’s data on a separate volume. If you already run Flywheel, substitute your existing Flywheel volume name for `flywheel-data` throughout this guide to keep your data.

```sh
IMAGE=ghcr.io/hindsightai/flywheel:next
docker pull "$IMAGE"
docker run --rm --entrypoint cat "$IMAGE" /opt/flywheel/node_modules/@hindsightai/flywheel/dist/seccomp.json > flywheel-seccomp.json
docker volume create flywheel-data
docker run -d --name flywheel --restart unless-stopped \
  -p 127.0.0.1:8080:8080 --shm-size=1g \
  --security-opt "seccomp=$(pwd)/flywheel-seccomp.json" \
  -v flywheel-data:/data "$IMAGE"
```

When `docker ps` shows the instance is healthy, print its sign-in link.

```sh
docker exec flywheel flywheel access-token
```

Open that link in your browser. For an HTTPS reverse proxy, set `FLYWHEEL_PUBLIC_URL` to its public origin on first startup. The web interface and API share port 8080. Embedded Postgres, the memory service and the sandboxed browser relay use private loopback ports. The browser supports an interactive window and keeps a profile for each team. Each image runs one desktop window at a time. Choose **Browsers → Open a browser** in your organization. The first session connects **Flywheel Browser** automatically.

The application runs as UID 1000. A named Docker volume receives the image’s ownership automatically. For a bind mount, give that UID write access first. The volume includes both PostgreSQL clusters, the encryption key, access token, files, browser profiles, harness logins and model caches. First startup can download memory models. Check readiness with `docker inspect -f '{{.State.Health.Status}}' flywheel`. Progress and failure details appear under `/data/.flywheel/default/logs` and `onboard.log` inside the container. Treat these files and backups as private.

Sign into a supported harness in the application. The full image includes ffmpeg and Chromium. Install optional media production tools with `docker exec -it flywheel flywheel media install`. Ensure the container has space for downloads. Model providers may require a provider credential. To use an existing Hindsight service, supply `FLYWHEEL_HINDSIGHT_URL` at first startup.

## Replace, back up and restore

Stop the instance before copying its volume so both databases are consistent. Choose a fresh backup volume for each snapshot. This example uses `flywheel-backup`.

```sh
docker stop -t 60 flywheel
docker volume create flywheel-backup
docker run --rm --user 0 --entrypoint cp \
  -v flywheel-data:/source:ro -v flywheel-backup:/target \
  "$IMAGE" -a /source/. /target/
```

Remove the stopped application container with `docker rm flywheel`. Recreate it with the upgraded image and the original data volume. For a rollback after a schema migration, start the previous image against a fresh volume copied from the backup using the same cold-copy command. Keep the backup until the upgraded instance is verified.

## Build from source

Allow about **30 GB of free disk space** for a build and a rebuild. In [one WSL test](https://github.com/hindsightai/flywheel/issues/30), the virtual disk grew to 31 GB, including 17.4 GB of Docker build cache. Actual usage depends on your platform and cached layers.

Install Node.js 22.19 or newer, pnpm and Docker. Run these commands from the repository root.

```sh
pnpm install
IMAGE=flywheel:local
scripts/build-app-image.sh -t "$IMAGE"
```

To run this image, start with the command that extracts `flywheel-seccomp.json` above. Keep `IMAGE=flywheel:local` in the same shell.

Check disk usage with `docker system df`. To reclaim space, run `docker builder prune` for unused build cache and `docker image prune` for dangling images. Both commands can affect other projects on the same Docker host. On WSL, freeing space inside Docker may leave the virtual disk at its current size on Windows.

## Verify a build

```sh
FLYWHEEL_VERIFY_IMAGE="$IMAGE" node scripts/verify-container.mjs
FLYWHEEL_VERIFY_IMAGE="$IMAGE" node scripts/verify-container.mjs --real-memory
```

The smoke test creates unique temporary volumes, publishes a loopback-only port and runs a deterministic agent fixture. It verifies browser isolation, the first-party viewer, video approval, byte-range playback, encrypted secrets and a cold restore. Pass `--keep` to retain its fixture for diagnosis. The first command uses in-memory test memory. The second starts the release’s managed memory service and retains a document using Hindsight’s chunks extraction mode. Set `FLYWHEEL_VERIFY_UPGRADE_FROM` to an earlier image to seed the volume on that release, upgrade it, and verify rollback by restoring the pre-upgrade copy. Neither command consumes a production sign-in.

For deployments supplying separate services, pull `ghcr.io/hindsightai/flywheel:<version>-runtime`. The runtime also has `next-runtime` and `latest-runtime` channel tags. Both variants support Linux AMD64 and ARM64. The bundled server is at `/opt/flywheel/node_modules/@hindsightai/flywheel/dist/server.js` and the web entry point at `/opt/flywheel/node_modules/@hindsightai/flywheel/dist/web/apps/web/server.js`.
