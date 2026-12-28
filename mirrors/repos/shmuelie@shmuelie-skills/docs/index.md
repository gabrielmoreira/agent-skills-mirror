---
_layout: landing
title: Shmuelie Copilot Skills
description: Reusable Agent Plugins 1.0 skills grouped into 14 focused plugins for GitHub Copilot CLI, Copilot app, VS Code, Claude, Codex, and Agent Skills harnesses.
---

# Shmuelie Copilot Skills

Reusable portable agent skills distilled from real software, infrastructure,
automation, and authoring projects. All 14 focused plugins ship as portable
[Agent Plugins 1.0](https://docs.github.com/en/copilot/reference/plugin-and-marketplace-reference)
packages and are indexed in both `.github/plugin/marketplace.json` and
`.claude-plugin/marketplace.json` — ready for **GitHub Copilot CLI**, the
**GitHub Copilot app**, **Visual Studio Code**, **Claude** (Claude Code CLI and
Cowork / desktop), **OpenAI Codex**, and other Agent Skills-compatible
harnesses without duplicating any `SKILL.md` files.

The marketplace supports two installation styles:

- **Focused plugins (recommended across all harnesses)** — add the marketplace
  and install only the subject areas you use.
- **Aggregate plugin (Copilot CLI)** — install every skill with one legacy
  Copilot CLI command.

## Quick start

**GitHub Copilot CLI:**

```text
copilot plugin install shmuelie/shmuelie-skills
```

**Claude Code CLI:**

```text
claude plugin marketplace add shmuelie/shmuelie-skills
claude plugin install shmuelie-dotnet@shmuelie-skills
```

**Other Agent Skills harnesses:**

```text
npx skills add shmuelie/shmuelie-skills
```

See the [installation guide](installation.md) for **GitHub Copilot app**,
**Visual Studio Code**, **Claude Cowork**, **OpenAI Codex**, updates, and
troubleshooting.

## Marketplace at a glance

| Plugins | Skills | Aggregate installs |
|---:|---:|---:|
| 14 | 55 | 1 |

## Focused plugins

| Plugin | Skills | Best for |
|---|---:|---|
| [`shmuelie-authoring`](plugins/shmuelie-authoring.md) | 5 | RFC-style specifications, readability, project proposals, artwork, and DocFX sites |
| [`shmuelie-ci`](plugins/shmuelie-ci.md) | 5 | Azure Pipelines PowerShell YAML, Managed DevOps Pools for private GitHub repos, Windows/Linux self-hosted GitHub Actions runners, and OIDC Trusted Publishing |
| [`shmuelie-copilot`](plugins/shmuelie-copilot.md) | 6 | Copilot sessions, reports, playbooks, scripted batch execution, and plugin/extension authoring |
| [`shmuelie-data`](plugins/shmuelie-data.md) | 1 | Local and cloud Parquet/Delta data analysis with LINQPad and DuckDB.NET |
| [`shmuelie-devenv`](plugins/shmuelie-devenv.md) | 5 | Shell/WSL reliability, user-mode Windows OpenSSH over Dev Tunnels, local .NET and Streamable HTTP OAuth 2.1 MCP servers, and read-only threat-model file analysis |
| [`shmuelie-dotnet`](plugins/shmuelie-dotnet.md) | 6 | Core .NET and C# engineering: setup, shared APIs, interop, Roslyn, OpenAPI clients, and event contracts |
| [`shmuelie-github`](plugins/shmuelie-github.md) | 5 | Issue/PR workflows, design readiness, repository administration, and releases |
| [`shmuelie-microsoft-store`](plugins/shmuelie-microsoft-store.md) | 2 | Microsoft Store MSIX submission, Partner Center compliance, and delta listing automation |
| [`shmuelie-msix`](plugins/shmuelie-msix.md) | 3 | MSIX servicing tasks, visual icon assets, and loose-file or remote deployment scripts |
| [`shmuelie-nuget`](plugins/shmuelie-nuget.md) | 4 | Library projects, NuGet authoring, CI, and releases |
| [`shmuelie-powershell`](plugins/shmuelie-powershell.md) | 4 | PowerShell scripting, profiles, PowerShell Gallery publishing, and Microsoft DSC v3 resources |
| [`shmuelie-systems`](plugins/shmuelie-systems.md) | 3 | Embedded C++, homelab infrastructure, and AI accelerators |
| [`shmuelie-typescript`](plugins/shmuelie-typescript.md) | 1 | Reliable TypeScript and Node.js command-line applications |
| [`shmuelie-winui`](plugins/shmuelie-winui.md) | 5 | WinUI 3 apps, Windows Community Toolkit, Native AOT, system-tray shells, and Windows desktop auth |

The aggregate `shmuelie-skills` plugin references all fourteen focused skill
directories. Each skill has exactly one focused owning plugin.

## How skills activate

Copilot CLI uses each skill's frontmatter `description` as its discovery
surface, so the relevant skill loads automatically when a request matches. You
can also name a skill explicitly:

```text
Use the powershell-scripting skill to review this deployment script.
```

A skill supplies domain context and workflow guidance. It does not install the
external tools it documents.

## Public by design

The marketplace excludes credentials, private endpoints, organization-only
systems, and tooling unavailable to public Copilot CLI users. See the
[contribution guide](contributing.md) to add a skill.
