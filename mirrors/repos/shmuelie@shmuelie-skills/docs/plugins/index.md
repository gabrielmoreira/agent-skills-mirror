---
title: Plugins
description: Browse all 14 focused GitHub Copilot CLI plugins and 55 reusable skills in the Shmuelie Copilot Skills marketplace.
---

# Plugins

Each skill belongs to exactly one focused plugin. The aggregate root plugin
(`shmuelie-skills`) loads all fourteen skill directories without duplicating
skill ownership.

| Plugin | Skills | Focus |
|---|---:|---|
| [`shmuelie-authoring`](shmuelie-authoring.md) | 5 | RFC-style specifications, readability, project proposals, artwork, and DocFX sites |
| [`shmuelie-ci`](shmuelie-ci.md) | 5 | Azure Pipelines PowerShell YAML, Managed DevOps Pools for private GitHub repos, Windows/Linux self-hosted GitHub Actions runners, and OIDC Trusted Publishing |
| [`shmuelie-copilot`](shmuelie-copilot.md) | 6 | Copilot sessions, reports, playbooks, scripted batch execution, and plugin/extension authoring |
| [`shmuelie-data`](shmuelie-data.md) | 1 | Local and cloud Parquet/Delta data analysis with LINQPad and DuckDB.NET |
| [`shmuelie-devenv`](shmuelie-devenv.md) | 5 | Shell/WSL reliability, user-mode Windows OpenSSH over Dev Tunnels, local .NET and Streamable HTTP OAuth 2.1 MCP servers, and read-only threat-model file analysis |
| [`shmuelie-dotnet`](shmuelie-dotnet.md) | 6 | Core .NET and C# engineering: setup, shared APIs, interop, Roslyn, OpenAPI clients, and event contracts |
| [`shmuelie-github`](shmuelie-github.md) | 5 | Issue/PR workflows, design readiness, repository administration, and releases |
| [`shmuelie-microsoft-store`](shmuelie-microsoft-store.md) | 2 | Microsoft Store MSIX submission, Partner Center compliance, and delta listing automation |
| [`shmuelie-msix`](shmuelie-msix.md) | 3 | MSIX servicing tasks, visual icon assets, and loose-file or remote deployment scripts |
| [`shmuelie-nuget`](shmuelie-nuget.md) | 4 | Library projects, NuGet authoring, CI, and releases |
| [`shmuelie-powershell`](shmuelie-powershell.md) | 4 | PowerShell scripting, profiles, PowerShell Gallery publishing, and Microsoft DSC v3 resources |
| [`shmuelie-systems`](shmuelie-systems.md) | 3 | Embedded C++, homelab infrastructure, and AI accelerators |
| [`shmuelie-typescript`](shmuelie-typescript.md) | 1 | Reliable TypeScript and Node.js command-line applications |
| [`shmuelie-winui`](shmuelie-winui.md) | 5 | WinUI 3 apps, Windows Community Toolkit, Native AOT, system-tray shells, and Windows desktop auth |

Total: **55 skills** across **14 focused plugins**.

## Installing

Install the aggregate plugin for all 55 skills:

```text
copilot plugin install shmuelie/shmuelie-skills
```

Or add the marketplace and install individual plugins — see the
[installation guide](../installation.md).
