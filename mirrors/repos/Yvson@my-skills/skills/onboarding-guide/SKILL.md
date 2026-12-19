---
name: onboarding-guide
description: Write a developer onboarding guide (setup, architecture tour, first tasks, where to ask) from the repo layout and docs. Use when the user asks for an "onboarding guide", "getting started doc", "new dev setup", or a first-week ramp-up document for a project.
metadata:
  namespace: onboarding
  topic: onboarding-guide
---

# Onboarding Guide

Write a guide that gets a new developer productive in day one and oriented in week one. Ground every step in the actual repo (read `package.json`/`pyproject.toml`/compose files, README, and folder structure). Output **only** the Markdown document.

## Template

```markdown
# Onboarding: <project name>

## What this is

<2–3 sentences: what the project does, who uses it, and the stack in one line.>

## Setup (day one)

1. <Prerequisite with version>
2. <Clone + install command>
3. <Env/config step — names only, never secret values>
4. <Run command> → verify: <observable success, e.g. "GET /health returns 200">

## Architecture tour

<The 5-minute mental model: main components and how they talk.
One mermaid diagram beats three paragraphs.>

## First tasks

1. <Good-first-issue style task with a link or label>
2. <Slightly larger task building on the first>

## Day-to-day

- Run tests: `<command>`
- Lint/format: `<command>`
- Branch/PR flow: <one line + link>

## Where to ask

- <channel/team> for <topic>
- <docs/wiki/runbooks> for <topic>

## Glossary

- **<term>** — <one-line definition in this project's sense>
```

## Rules

- **Verify setup steps against the repo.** Commands, file names, and versions must exist — read the manifests, never guess. Mark anything unverifiable `<TODO: verify>`.
- **Success is observable:** every setup stage ends with a check ("you should see …"), not "it should work".
- **No secrets, ever:** name env vars and where to get them (vault, team lead), never values.
- **Architecture tour is a map, not a manual:** components + interactions + where the code lives. Link deeper docs instead of duplicating them.
- **First tasks are real but safe:** labeled good-first-issues or doc fixes with a clear done-state.
- Keep it to ~2 pages. A new dev should finish setup in under an hour; if a step takes longer, say so and why.
