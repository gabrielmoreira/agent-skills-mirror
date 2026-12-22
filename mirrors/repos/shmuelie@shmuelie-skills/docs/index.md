---
title: Shmuelie Copilot Skills
description: Reusable GitHub Copilot CLI skills grouped into 14 focused plugins for .NET, WinUI 3, MSIX, PowerShell, CI/CD, GitHub, and technical authoring.
---

# Shmuelie Copilot Skills

Reusable [GitHub Copilot CLI](https://docs.github.com/en/copilot/concepts/agents/copilot-cli/about-cli-plugins)
skills distilled from real software, infrastructure, automation, and authoring
projects.

The marketplace supports two installation styles:

- **Aggregate plugin** — install every skill with one command.
- **Focused plugins** — install only the subject areas you use.

## Quick start

```text
copilot plugin install shmuelie/shmuelie-skills
```

Then, inside an interactive session:

```text
/skills list
```

See the [installation guide](installation.md) for focused plugins, updates, and
troubleshooting.

## Marketplace at a glance

| Plugins | Skills | Aggregate installs |
|---:|---:|---:|
| 14 | 50 | 1 |

## Focused plugins

| Plugin | Skills | Best for |
|---|---:|---|
| [`shmuelie-authoring`](plugins/shmuelie-authoring.md) | 5 | RFC-style specifications, readability, project proposals, artwork, and DocFX sites |
| [`shmuelie-ci`](plugins/shmuelie-ci.md) | 2 | Azure Pipelines PowerShell YAML and Windows self-hosted GitHub Actions runners |
| [`shmuelie-copilot`](plugins/shmuelie-copilot.md) | 6 | Copilot sessions, reports, playbooks, scripted batch execution, and plugin/extension authoring |
| [`shmuelie-data`](plugins/shmuelie-data.md) | 1 | Local and cloud Parquet/Delta data analysis with LINQPad and DuckDB.NET |
| [`shmuelie-devenv`](plugins/shmuelie-devenv.md) | 3 | Shell/WSL reliability, local .NET MCP servers, and read-only threat-model file analysis |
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
