---
name: ci-workflow-writer
description: Write a CI workflow (GitHub Actions by default) for lint/typecheck/test/build with caching, matrix, and artifact handling. Use when the user asks to "write a CI workflow", "GitHub Actions for...", "set up CI", or needs a pipeline for a repo.
metadata:
  namespace: ci
  topic: ci-workflow-writer
---

# CI Workflow Writer

A pipeline that fails fast, caches well, and matches the repo's real commands. Ground every step in the actual manifests/scripts. Output **only** the workflow YAML (plus a 2–3 line note).

## Template

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: <setup toolchain with cache>
        uses: <setup-action>@v<major>
        with:
          cache: <dependency-cache>
      - run: <lint command>
      - run: <typecheck command>
      - run: <test command>
      - run: <build command>
```

## Rules

- **Real commands only:** read `package.json` scripts, `pyproject.toml`, `Makefile`, etc. Invented commands fail on first run — `<TODO>` placeholders instead.
- **Fail fast ordering:** lint → typecheck → unit tests → build. Expensive steps (E2E, integration) gated or on schedule when slow — say so.
- **Cache dependencies** via the setup action's cache keyed on lockfiles; pin action versions (major tags minimum, SHAs for security-sensitive orgs — note the trade-off).
- **Least-privilege permissions:** `permissions: contents: read` default; write only where needed (releases, comments) with a comment why.
- **No secrets in logs:** secrets via `secrets.*` context only, never echoed; fork PRs get no secrets — note the limitation.
- **Matrix only when justified** (multiple OS/versions actually supported) — not cargo-culted.
- Verify YAML parses when possible. Keep it to ~1 workflow file; split deploy into a separate workflow when asked.
