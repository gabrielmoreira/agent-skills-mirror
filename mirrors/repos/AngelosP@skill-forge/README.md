# Skillforge

**Turn the way you work into a skill GitHub Copilot can use.**

Describe a repeatable task in plain English. Skillforge writes a reusable skill, then helps you test whether Copilot chooses it for the right requests and gets the work right. A skill is a folder of instructions, starting with `SKILL.md`, that Copilot can load when it needs them. You can work in Copilot chat or use the `skillforge` command line.

[Website](https://angelosp.github.io/skill-forge/) · [Get started](#quick-start) · [v1.2.0 release](https://github.com/AngelosP/skill-forge/releases/tag/v1.2.0) · [Full evidence](docs/BENCHMARKS.md)

## Fewer mistaken skill loads in Copilot

The latest sealed comparison met its preregistered **BETTER** rule: fewer loads for look-alike requests, with the matching-request and correctness guards intact. **This is a qualified result over 31 of 32 tasks, not a fully complete run.** An interrupted correctness trial left one task incomplete; the unchanged rule permits a verdict with at least 24 complete tasks. Recorded execution status remains **incomplete**.

| Pooled over the 31 complete tasks | Skillforge | Archived Anthropic skill-creator drafts |
| --- | --- | --- |
| Picked by mistake, for look-alike requests | **3/1,116 (0.3%)** | 68/1,115 (6.1%) |
| Picked for matching requests | **717/743 (96.5%)** | 709/744 (95.3%) |
| Correct output | **90/93** | 90/93 |

Both creators' skills were tested **in Copilot**. This is not Copilot versus Claude. The study wrote 96 new Skillforge drafts and reused 96 archived Anthropic drafts on earlier task briefs, with newly sealed requests. The author model was `claude-sonnet-5.5`; the model using the skills was `claude-haiku-5.5`. Loads above mean the skill was chosen on the first tool call. The pooled counts describe the result; the verdict uses equally weighted task differences.

These were instructions-only first drafts, with one skill offered at a time. The result does not establish general superiority, competition between several skills, or the effectiveness of improvement loops. The CLI's cheaper default is still `claude-haiku-4.5`; the examples below explicitly choose the study's author model instead.

Read the unchanged [original results, interruptions and limits](tests/benchmarks/creator-comparison/look-alikes-results-20261205/RESULTS.md), published 2026-12-05. The [earlier comparison](docs/BENCHMARKS.md#head-to-head-in-copilot) found NOT WORSE and remains a separate record. An earlier 12-task study also found 22/24 correct trials with a Skillforge skill versus 3/24 without one; [all studies and their limits](docs/BENCHMARKS.md) are available.

## Quick start

### 1. Get the source

Use **Windows, PowerShell, Node.js 26 (recommended), the GitHub CLI, and VS Code with Copilot chat**. Sign in with `gh auth login` using an account with Copilot access. Windows is the only platform tested live. Supported Node versions and prerequisite links: [setup guide](docs/RUN.md#prerequisites).

Download the [**v1.2.0 source ZIP**](https://github.com/AngelosP/skill-forge/archive/refs/tags/v1.2.0.zip), extract it, and open a PowerShell terminal in the extracted root: the folder containing `install.ps1` and `tools`. Prefer Git? The [setup guide](docs/RUN.md#set-up) has a clone alternative.

### 2. Set up the tool and chat helper

Run these first four commands one at a time, stopping if one fails. There is no `package.json` at the root, so enter the tool folder before using npm:

```powershell
Set-Location .\tools\copilot-skill-creator
npm ci --ignore-scripts
npm run skillforge -- doctor
[Environment]::SetEnvironmentVariable('SKILLFORGE_ROOT', (Get-Location).Path, 'User')
```

`doctor` checks your setup without sending a prompt or spending premium requests. Preview the chat-helper copy with `..\..\install.ps1 -WhatIf`. It overwrites matching files in your Copilot skills folder and deletes nothing. When you are happy with that destination and copy, run:

```powershell
..\..\install.ps1
```

Keep the extracted source folder: the installed helper uses it through `SKILLFORGE_ROOT`. An extracted compiled `.tgz` is not a substitute for that source folder. If a script is blocked, follow your organization's PowerShell policy; do not bypass managed controls.

### 3. Create your first skill in your own project

Restart VS Code and your terminal so they see the new environment variable. **Open the project where you want to use the skill, not the Skillforge source folder.** Paste this into Copilot chat:

```text
Use copilot-skill-creator to create a skill named meeting-actions in .skillforge\drafts\meeting-actions in this project. Turn meeting notes into action-items.md: one checklist item per action, with its owner and due date. Include only actions supported by the notes. Mark missing owners or dates as Not specified; do not invent information.

Use claude-sonnet-5.5 to author the skill.
```

The `copilot-skill-creator` helper tells Copilot to show a free preview of each command that spends premium requests, state the most sessions it can start, and wait for your yes to that command. It tells Copilot to show you the draft and its assumptions, help you review and test it, and ask again, naming the exact folder, before installing. You don't need to ask for those steps.

**A draft is not an installed skill.** After you review and test the draft, choose your project or a personal install for all projects. On the command line, use `--project <your-project-folder>` or `--scope personal`: otherwise installation uses the nearest `.git` folder or the current folder, which can be the Skillforge repository or tool folder. Start a new chat after installing your skill.

For a copyable **free CLI creation preview**, explicit install destinations, and troubleshooting, follow [Create your first skill](docs/RUN.md#create-your-first-skill). No Claude installation or Anthropic account is needed. Skillforge is inspired by Anthropic's skill-creator, but is a separate tool built for Copilot.

**New in v1.1.0:** a skill can optionally carry your own liked and disliked examples, so its outputs are judged by your taste, either by you or by an AI judge measured against you first. See [Judge style with your own examples](docs/RUN.md#optional-judge-style-with-your-own-examples).

## Is it safe to use?

Skillforge is careful with your money, your files and your secrets, and it says plainly where that care stops.

**What it does to protect you:**

- **It asks before it spends.** In Copilot chat, the skill tells Copilot to preview every command that starts AI sessions and tell you the most sessions it can start. Copilot then runs the command only after you say yes, and each yes covers one command. On the command line, `--dry-run` shows the plan for free. For tests and improvement loops, `--max-runs` refuses a plan that would start more sessions than you allow; the default is 60.
- **It never overwrites your skills behind your back.** New and edited skills are written to a new folder. Generating tests writes only into a new or empty folder, and importing Anthropic's tests moves their file aside before writing the new one. For authored skills, only `apply --apply` and `install --apply --replace` replace an existing skill. They save the old version first and print the command that restores it. In chat, the helper tells Copilot to name the exact folder and ask again before it installs a skill or replaces one. The helper's separate `install.ps1` setup copy overwrites matching files without an archive, as described above; preview it with `-WhatIf` first.
- **Tests run fenced in.** Each test session gets:
  - a fresh Copilot runtime that doesn't load your settings or installed skills;
  - a throwaway folder that is deleted afterwards;
  - only file tools: no shell, no web access, no MCP servers.

  It may read only its folder and the skill under test, and write only to its folder. The one exception is the runtime's own session folder, which the runtime uses without asking; writes there are flagged. Each session is checked afterwards. A file call outside those folders, an extra tool or a changed input makes it invalid, so it is reported instead of scored.
- **Your secrets are kept out of the way.** The test runtime gets only a short list of your environment variables: system and profile folders, temp folders, locale, and proxy and certificate settings. Other variables, such as API keys, are withheld. If you set a token variable such as `GH_TOKEN`, it isn't copied either: Skillforge gives the token to the Copilot SDK, which passes it to the runtime under its own name so it can sign in. The AI in a test session has no shell, so it has no direct way to read any of these. Results record which proxy and certificate settings were set, never their values, because a proxy address can hold a password. Before results are recorded, text that looks like a token or password is replaced, and so is your home folder's path.
- **Every change to the tool is checked.** For each push to `main` or pull request that touches the tool, CI runs the type check, the linter, the offline tests and the build on Windows, with Node 22, 24 and 26. It needs no sign-in and spends nothing.

**Where the protection stops:**

- In chat, asking first is an instruction that Copilot follows, not something the code enforces. The command line runs what you tell it to.
- The rules on the AI are a permission policy, not an operating-system sandbox. The runtime runs with your user rights.
- Your prompts, the skill and every file the AI reads go to the GitHub Copilot service, as in any Copilot chat.
- Secret scanning is best effort. Copies of the files the AI wrote are kept unchanged, and review pages and snapshots keep file paths. Read a results folder before you share it.
- If the runtime can't report a session's tool list, a finished session is still scored.
- `package` leaves out files that usually hold secrets, such as `.env`, by name only. It doesn't look inside files.
- A skill you install from someone else can tell Copilot to do anything Copilot can do. Read it first, as you would a script.
- It has been tested live only on Windows, with Node 26.

The details, including what is only tested offline: [security.md](tools/copilot-skill-creator/docs/security.md) and [What a trial can touch](tools/copilot-skill-creator/docs/evaluation-methodology.md#what-a-trial-can-touch).

## Docs

| Doc | Covers | Read when |
| --- | --- | --- |
| [tools/copilot-skill-creator/README.md](tools/copilot-skill-creator/README.md) | The CLI: commands, examples, cost and safety, with links to its full docs | You want to use Skillforge |
| [docs/RUN.md](docs/RUN.md) | Download, setup, first skill, optional style judging with your own examples, settings, tests, troubleshooting | You are getting started or running the tests |
| [docs/DEPLOY.md](docs/DEPLOY.md) | Installing the chat skill, rollback, CLI releases and GitHub Pages | You install, upgrade, release or publish the site |
| [docs/BENCHMARKS.md](docs/BENCHMARKS.md) | Every study comparing Skillforge with Anthropic's skill-creator | You want evidence that it works, or plan a new study |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | The parts of the repository and how they connect | You need the big picture before changing something |
| [docs/CONVENTIONS.md](docs/CONVENTIONS.md) | Code style, shared pieces, line endings, commits, pitfalls | You change code or docs |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Branches, checks before committing, benchmark rules | You commit a change |
| [SECURITY.md](SECURITY.md) | Private vulnerability reporting and security boundaries | You need to report a security problem |
| [AGENTS.md](AGENTS.md) | Commands, gotchas and boundaries for coding agents | An AI agent works in this repository |
| [CHANGELOG.md](CHANGELOG.md) | Notable user-visible changes | You upgrade, or want to see what changed |
| [docs/decisions/0001-judge-skillforge-in-copilot.md](docs/decisions/0001-judge-skillforge-in-copilot.md) | Why Skillforge is judged by how its skills work in Copilot | You design a comparison or set goals |
| [docs/decisions/0002-evaluate-skills-without-a-shell.md](docs/decisions/0002-evaluate-skills-without-a-shell.md) | Why test sessions get file tools but no shell | You want to give test sessions more tools |
| [docs/decisions/0003-own-repository-keeping-the-layout.md](docs/decisions/0003-own-repository-keeping-the-layout.md) | Why Skillforge moved to its own repository and kept its folder layout | You want to move folders or rewrite old study pins |
| [docs/decisions/0004-byte-exact-benchmark-records.md](docs/decisions/0004-byte-exact-benchmark-records.md) | Why study records must keep their exact bytes | You touch `tests/benchmarks/` or line-ending settings |

## License

Apache-2.0: [LICENSE](LICENSE). Code adapted from Anthropic's skill-creator is credited in [NOTICE.md](tools/copilot-skill-creator/NOTICE.md).
