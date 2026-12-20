---
name: codebase-tour
description: Map an unfamiliar codebase (entry points, layers/modules, data flow, key files, how to run/test) from the actual repo structure. Use when the user asks for a "codebase tour", "architecture overview of this repo", "where is X handled", or needs orientation before working in a project.
metadata:
  namespace: code
  topic: codebase-tour
---

# Codebase Tour

Orient a developer in an unfamiliar repo from evidence: manifests, folder structure, entry points. Output **only** the Markdown tour.

## Format

```markdown
## Tour: <repo/project>

**What it is:** <1–2 sentences from README/manifests>

**Entry points**
| Entry | File | Role |
|---|---|---|
| <app/CLI/worker> | `<path>` | <what starts here> |

**Map**
```mermaid
flowchart TD
    <component> --> <component>
```

**Layers/modules**
- `<path>` — <responsibility, key files>

**Data flow (one request, end to end)**
1. <step> → 2. <step> → 3. <step>

**Run / test**
- Run: `<command>` · Test: `<command>` · Lint: `<command>`

**Where things live**
- <concern> → `<path>`
```

## Rules

- **Evidence only:** derive entries, commands, and structure from manifests (`package.json`, `pyproject.toml`, compose files), READMEs, and folder listings. Never guess entry points or commands — `<TODO: verify>` when unsure.
- **One mermaid map maximum**, components only (no file-level sprawl). If the system needs two diagrams, the tour is too broad — split it.
- **Data flow is one traced request**, not an architecture essay. Name real files/functions per step.
- **"Where things live" is the most-used section:** map concerns (auth, config, tests, migrations) to paths a developer will actually open.
- **No invented structure:** folders/files that don't exist must not appear. Flag dead/legacy areas when evident instead of presenting them as current.
- Keep it to ~2 pages. Link deeper docs (ADRs, runbooks) instead of duplicating them.
