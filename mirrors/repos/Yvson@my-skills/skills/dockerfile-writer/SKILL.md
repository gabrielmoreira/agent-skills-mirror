---
name: dockerfile-writer
description: Write a production-ready Dockerfile (multi-stage, pinned bases, non-root, layer caching, healthcheck) for a service. Use when the user asks to "write a Dockerfile", "containerize this app", "Dockerfile for...", or needs an image build for a project.
metadata:
  namespace: docker
  topic: dockerfile-writer
---

# Dockerfile Writer

Multi-stage, cached, non-root, small. Ground base images/commands in the actual project (manifests, lockfiles, entrypoints). Output **only** the Dockerfile (plus a 2–3 line build/run note).

## Template

```dockerfile
# syntax=docker/dockerfile:1

# ---- Build ----
FROM <builder-image>:<pinned-tag> AS build
WORKDIR /app
COPY <manifests/lockfiles> ./
RUN <install deps>
COPY . .
RUN <build command>

# ---- Runtime ----
FROM <runtime-image>:<pinned-tag>
WORKDIR /app
RUN groupadd -r app && useradd -r -g app app
COPY --from=build /app/<artifact> ./
USER app
EXPOSE <port>
HEALTHCHECK CMD <probe>
ENTRYPOINT ["<entrypoint>"]
```

## Rules

- **Multi-stage always** (build deps never ship). Pin base images to specific tags (not `latest`); digest pinning when the org requires it — note it, don't invent digests.
- **Cache-friendly layering:** copy manifests/lockfiles first, install, then copy source. `.dockerignore` recommended (node_modules, .git, tests) — list it when relevant.
- **Non-root runtime user** (`USER app`), minimal packages, no build tools in the final stage.
- **Entrypoint exec form** (`ENTRYPOINT ["..."]`) so signals (SIGTERM) reach the app; `CMD` for default args. Shell form only with a stated reason.
- **Healthcheck** matching the app's real health endpoint/command — never a fake `true`.
- **Secrets never baked in:** no `ARG` secrets persisted in layers; runtime env/secret mounts only. Flag any secret found in build context.
- Ground everything in the repo (real build commands, ports, entrypoints). Unknowns → `<TODO>` placeholders. Verify with `docker build` when possible and report real results.
