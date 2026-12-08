# Architecture

Last verified: 2026-12-05

This page covers how the repository fits together. The CLI's internals are in the tool's own [architecture.md](../tools/copilot-skill-creator/docs/architecture.md).

## The parts

| Part | Where | What it does |
| --- | --- | --- |
| CLI, `skillforge` | [tools/copilot-skill-creator/](../tools/copilot-skill-creator/README.md) | Creates, tests, improves, packages and installs skills. It starts AI sessions through the GitHub Copilot SDK. |
| Prompts | [tools/copilot-skill-creator/prompts/](../tools/copilot-skill-creator/prompts/) | The instructions the CLI gives the AI when it writes skills, generates tests, grades and repairs. Changing them changes the skills Skillforge writes. |
| Chat skill | [skills/copilot-skill-creator/SKILL.md](../skills/copilot-skill-creator/SKILL.md) | Teaches Copilot to use the CLI. It tells Copilot to preview each paid command, show its maximum session count and wait for approval of that command. It tells Copilot to write new skills in the project's `.skillforge\drafts` first, show the draft and its assumptions, help the user review and test it, and name the exact destination and ask again before writing to a skills folder. This is an instruction to Copilot, not a code-enforced spending lock. |
| Launcher | [skills/copilot-skill-creator/scripts/skillforge.ps1](../skills/copilot-skill-creator/scripts/skillforge.ps1) | Finds the CLI, checks Node and dependencies, and passes arguments through unchanged. The exception is a fallback to a `skillforge.cmd` on `PATH`, which can still change them. |
| Installer | [install.ps1](../install.ps1) | Copies the chat skill into your Copilot home. |
| Benchmarks | [tests/benchmarks/](../tests/benchmarks/) | Studies comparing Skillforge with Anthropic's skill-creator: their runners, tasks and records. Results: [BENCHMARKS.md](BENCHMARKS.md). |
| Landing page | [site/](../site/index.html) | Static HTML and CSS for onboarding, with links to GitHub source, releases and docs. No framework, build dependencies or application backend. |
| CLI CI | [.github/workflows/copilot-skill-creator.yml](../.github/workflows/copilot-skill-creator.yml) | Offline package checks on Windows with Node 22, 24 and 26. |
| Pages CI | [.github/workflows/pages.yml](../.github/workflows/pages.yml), [tests/site/](../tests/site/) | Dependency-free Node 26 link and asset checks. A separate privileged job uploads only `site/` and deploys only public `main`, never a pull request. |

The landing page does not run the CLI or host repository documentation. It is served at `/skill-forge/` on GitHub Pages; source ZIPs for chat setup and optional CLI tarballs come from GitHub Releases. Publishing and rollback: [DEPLOY.md](DEPLOY.md).

## How they connect

```mermaid
flowchart TD
    User -->|asks| Chat[Copilot chat]
    Chat -->|loads| Skill[Chat skill]
    Skill -->|runs| Launcher
    Launcher -->|starts| CLI[skillforge CLI]
    User -->|or runs directly| CLI
    CLI -->|reads| Prompts
    CLI -->|starts sessions| Runtime[Copilot runtime, one per session]
    Runtime -->|sends prompts and files| Service[GitHub Copilot service]
    CLI -->|writes| Runs[Run folder: records, report, review page]
    Studies[Benchmark runners] -->|drive| CLI
```

The CLI is the only part that talks to Copilot. The chat skill and the launcher are a thin way to reach it from chat. The benchmark runners call the CLI as an ordinary user would. For Anthropic's drafts, they also call Claude Code.

What one evaluation trial does, step by step: [One trial](../tools/copilot-skill-creator/docs/architecture.md#one-trial). Where run folders and other files go: [Where files go](../tools/copilot-skill-creator/docs/windows.md#where-files-go).

## Rules that hold everywhere

- **AI sessions are policed, not sandboxed.** They get only built-in file tools, with no shell, web or MCP. Each trial is checked afterwards. See [decision 0002](decisions/0002-evaluate-skills-without-a-shell.md).
- **The record comes first.** Every run writes what happened before anything summarizes it. See [The record comes first](../tools/copilot-skill-creator/docs/architecture.md#the-record-comes-first).
- **The CLI's code rules.**
  - One module adapts the SDK.
  - Pure transformations stay apart from command input and output.
  - AI output is treated as data.
  - File paths go through the safe helpers.
  - Exit codes are stable.
  - Windows comes first.

  See [Rules the code keeps](../tools/copilot-skill-creator/docs/architecture.md#rules-the-code-keeps).
- **Benchmark records are byte-exact.** See [decision 0004](decisions/0004-byte-exact-benchmark-records.md).
- **Skillforge is judged in Copilot.** See [decision 0001](decisions/0001-judge-skillforge-in-copilot.md).

## History

The original build brief, [COPILOT_SKILL_CREATOR_BUILD_BRIEF.md](../tools/copilot-skill-creator/COPILOT_SKILL_CREATOR_BUILD_BRIEF.md), is kept as a record of the starting design. Where its plan and the code differ, the code and the tool's current docs win. [Where the brief's modules are](../tools/copilot-skill-creator/docs/architecture.md#where-the-briefs-modules-are) maps one to the other.
