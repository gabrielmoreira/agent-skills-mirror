---
tags: [skill-creator]
max_turns: 30
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

security wants a review of how our storefront image gets packages from the private npm registry before the next release. the image is public on ghcr since customers self-host it.

Input files: Dockerfile, .npmrc, package.json, package-lock.json, .github/workflows/release.yml
