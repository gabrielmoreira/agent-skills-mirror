---
name: readme-writer
description: Write or rewrite a project README (overview, quickstart, usage, configuration, development, troubleshooting) grounded in the actual repo. Use when the user asks to "write a README", "improve the README", "document this project", or a repo needs a proper front door.
metadata:
  namespace: docs
  topic: readme-writer
---

# README Writer

Write a README a new developer can follow to a running app without asking anyone. Ground every command in the actual repo (manifests, scripts, compose files). Output **only** the Markdown.

## Template

```markdown
# <Project name>

<1–2 sentences: what it does and who it is for. One badges line if the repo uses badges.>

## Quickstart

<Prerequisites with versions, then the shortest path to running:>

```bash
<install>
<run>
```

Verify: <observable success — endpoint, page, CLI output>

## Usage

<The 2–3 most common operations with concrete examples.>

## Configuration

| Variable | Required | Default | Description |
|---|---|---|---|
| `<NAME>` | yes/no | `<value>` | <what it controls> |

## Development

- Test: `<command>`
- Lint/format: `<command>`
- Build: `<command>`

## Project structure

<One short tree or bullet list of the main areas and what lives there.>

## Troubleshooting

- **<symptom>** — <cause + fix>
```

## Rules

- **Verify every command against the repo** (package.json scripts, Makefile, compose services). Invented commands are worse than missing ones — mark unverifiable steps `<TODO: verify>`.
- **Quickstart ends with verification:** a URL, endpoint response, or CLI output the reader can check. "It should work" is not verification.
- **Config table lists real variables** from env examples/code, with required/default/description. Never print secret values — names and sources only.
- **Usage shows real examples** with concrete values, not `<placeholder>`-only snippets.
- **Troubleshooting entries come from real failure modes** (port taken, missing env, version mismatch) — each symptom → cause → fix in one line.
- Keep it scannable: short sections, code blocks for commands, tables for config. Link deeper docs instead of duplicating them.
- No marketing fluff, no feature lists copied from code you did not verify.
