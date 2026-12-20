---
name: linux-container-helper
description: Work with Linux containers day to day (docker/podman ps/logs/exec/compose, images, volumes, cleanup, networking basics). Use when the user asks "container logs", "docker compose up", "remove unused images", "exec into container", or needs container commands.
metadata:
  namespace: linux
  topic: container-helper
---

# Linux Container Helper

Inspect first, act second, clean up safely. Output **only** the Markdown with exact commands (docker shown; podman equivalents noted).

## Format

```markdown
## Task: <inspect/run/logs/cleanup> — <docker|podman>

**Inspect**
```bash
docker ps -a                       # all containers + status
docker images                      # local images
docker volume ls                   # named volumes
docker stats                       # live CPU/mem per container
```

**Logs / exec**
```bash
docker logs -f --tail 100 <container>
docker exec -it <container> sh     # interactive shell (bash may not exist)
```

**Compose lifecycle**
```bash
docker compose up -d --build       # build + start detached
docker compose logs -f <service>
docker compose down                # stop + remove containers/networks (volumes kept)
docker compose down -v             # ALSO deletes volumes — data loss, confirm first
```

**Cleanup (safe order)**
```bash
docker system df                   # reclaimable space per category
docker image prune                 # dangling images
docker container prune             # stopped containers
docker system prune                # all of the above (NOT volumes by default)
```

**Verify:** `docker ps` — <expected running set>
```

## Rules

- **Inspect before acting:** `ps -a`/`images`/`system df` first; never prune blind.
- **`down -v` and `volume rm` destroy data** — flag explicitly with the confirmation gate. Default `system prune` keeps volumes; say so.
- **Exec shell fallback:** many images lack `bash` — default to `sh`, note `bash` when available.
- **Podman differences** in one line when relevant (rootless by default, `podman compose` vs `docker-compose` binary).
- **Resource limits pointer:** runaway containers → `--memory`/`--cpus` or compose `deploy.resources` — one-line note, not a tuning guide.
- Exact commands with verification. No invented container/image/service names — `<TODO>` placeholders.
