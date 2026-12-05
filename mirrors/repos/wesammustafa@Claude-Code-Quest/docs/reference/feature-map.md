# Feature map

<sub>Verified against Claude Code v2.1.311 (stable) on 2026-12-04</sub>

Every current Claude Code feature and surface a Learner is likely to meet, with its stability label in the docs' own words and the plans or providers that have it. Each feature links its official page and, where a course lesson or lab teaches it, the course pages that teach it. For what changed recently, see the official [CHANGELOG](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md) and [What's new](https://code.claude.com/docs/en/whats-new).

How to read it:

- **Label** quotes the sentence where the docs mark a feature as beta, research preview or experimental. A dash means the docs carry no label.
- **Who gets it** comes from [Feature availability](https://code.claude.com/docs/en/feature-availability), or from the feature's own page where that page has no row. "Every provider" means a Claude subscription, the Claude Console, Claude Platform on AWS, Amazon Bedrock, Google Cloud's Agent Platform and Microsoft Foundry alike: the CLI and everything that runs locally work on all of them.
- The guide carries no prices or usage limits; see [claude.com/pricing](https://claude.com/pricing).

## Where you run it

| Feature | Label | Who gets it |
|---|---|---|
| [Terminal](https://code.claude.com/docs/en/quickstart); taught in [Start Claude Code and check what it tells you](../../courses/real-world/docs/beginner/01-start-and-check.md) | – | Every provider |
| [VS Code](https://code.claude.com/docs/en/vs-code) | – | Every provider |
| [JetBrains IDEs](https://code.claude.com/docs/en/jetbrains) | The page has no label sentence, but its settings path reads "Claude Code [Beta]" | Every provider |
| [Desktop app](https://code.claude.com/docs/en/desktop) | On Linux: "Linux support for the Claude desktop app is in beta." ([Linux](https://code.claude.com/docs/en/desktop-linux)) | A Claude subscription; on Bedrock, Agent Platform and Foundry, and with a Console API key, through Claude Desktop on 3P |
| [Cloud sessions on the web](https://code.claude.com/docs/en/claude-code-on-the-web) | – | Pro, Max, Ultra and Team; Enterprise with a premium or Chat + Claude Code seat |
| [Mobile](https://code.claude.com/docs/en/mobile) | – | A Claude subscription |
| [Remote Control](https://code.claude.com/docs/en/remote-control) | – | Pro, Max and Ultra; Team and Enterprise once an admin turns it on |
| [Claude Code in Slack](https://code.claude.com/docs/en/slack) | – | Pro, Max and Ultra, in a Slack workspace no organization has connected to Claude Tag; Team and Enterprise use Claude Tag |
| [Claude Tag](https://claude.com/docs/claude-tag/overview) | Marked "Public Beta" on its page | Team and Enterprise, on Anthropic's own service |
| [Claude in Chrome](https://code.claude.com/docs/en/chrome) | – | Pro, Max, Ultra, Team or Enterprise |
| [Computer use](https://code.claude.com/docs/en/computer-use) | "Computer use is a research preview on macOS that requires a Pro, Max, or Ultra plan." | Pro, Max and Ultra |
| [Dispatch](https://code.claude.com/docs/en/desktop#sessions-from-dispatch) | – | Pro, Max and Ultra |
| [Voice dictation](https://code.claude.com/docs/en/voice-dictation) | – | A Claude subscription |

## In a session

| Feature | Label | Who gets it |
|---|---|---|
| [Plan mode](https://code.claude.com/docs/en/permission-modes); taught in [Give Claude a clear job](../../courses/real-world/docs/beginner/02-give-claude-a-clear-job.md) | – | Every provider |
| [Auto mode](https://code.claude.com/docs/en/permission-modes); taught in [Give Claude a clear job](../../courses/real-world/docs/beginner/02-give-claude-a-clear-job.md) | – | A Claude subscription, the Console and Claude Platform on AWS; on Bedrock, Agent Platform and Foundry with newer models only. Team and Enterprise admins can turn it off |
| [Checkpointing and rewind](https://code.claude.com/docs/en/checkpointing); taught in [Steer, undo and start fresh](../../courses/real-world/docs/beginner/04-steer-undo-and-start-fresh.md) | – | Every provider |
| [CLAUDE.md memory](https://code.claude.com/docs/en/memory); taught in [Decide what Claude should remember](../../courses/real-world/docs/intermediate/01-decide-what-to-remember.md) | – | Every provider |
| [Sandbox](https://code.claude.com/docs/en/sandboxing); taught in [Decide what each part may touch](../../courses/real-world/docs/intermediate/03-decide-what-each-part-may-touch.md) and [Bound an unattended run](../../courses/real-world/docs/advanced/03-bound-an-unattended-run.md) | – | Every provider |
| [Output styles](https://code.claude.com/docs/en/output-styles) | – | Every provider |
| [Status line](https://code.claude.com/docs/en/statusline) | – | Every provider |
| [`/goal`](https://code.claude.com/docs/en/goal); taught in [Goals and saved workflows](../../courses/real-world/docs/advanced/lab-goals-and-workflows.md) | – | Every provider |
| [`/powerup`](https://code.claude.com/docs/en/commands) | – | The docs state no limit |
| [Fast mode](https://code.claude.com/docs/en/fast-mode) | "Fast mode for Claude Fable 5.2 and Claude Opus 5.5 is available. Fast mode for Claude Opus 5 is in research preview." Fast mode on Fable 5.2 requires Claude Code v2.1.321 or later. | A Claude subscription, paid for with usage credits (an Owner turns it on for Team and Enterprise), and Console organizations with access provisioned; not Claude Platform on AWS, Bedrock, Agent Platform or Foundry. From v2.1.322, Agent Platform too, on Fable 5.2 ([Use fast mode on Agent Platform](https://code.claude.com/docs/en/fast-mode#use-fast-mode-on-agent-platform)) |
| [Advisor](https://code.claude.com/docs/en/advisor) | "The advisor tool is experimental and requires the Anthropic API." | A Claude subscription and the Console |
| [Web search](https://code.claude.com/docs/en/tools-reference#websearch-tool-behavior) | – | A Claude subscription, the Console, Claude Platform on AWS and Foundry; on Agent Platform with Opus 4, Sonnet 4, Haiku 4.5 and later models; not Bedrock |

## Extending Claude Code

| Feature | Label | Who gets it |
|---|---|---|
| [Skills](https://code.claude.com/docs/en/skills); taught in [Turn a repeated job into a skill](../../courses/real-world/docs/intermediate/02-turn-a-repeated-job-into-a-skill.md) | – | Every provider |
| [Hooks](https://code.claude.com/docs/en/hooks-guide); taught in [Hooks that fail closed](../../courses/real-world/docs/intermediate/lab-hooks-fail-closed.md) | – | Every provider |
| [Agent hooks](https://code.claude.com/docs/en/hooks-guide#agent-based-hooks) | "Agent hooks are experimental." | As for hooks |
| [Subagents](https://code.claude.com/docs/en/sub-agents); taught in [Bring in a second reviewer](../../courses/real-world/docs/intermediate/04-bring-in-a-second-reviewer.md) and [Choose how to split the work](../../courses/real-world/docs/advanced/01-split-the-work.md) | – | Every provider |
| [MCP](https://code.claude.com/docs/en/mcp); taught in [Connect an outside tool when it earns its place](../../courses/real-world/docs/intermediate/05-connect-an-outside-tool.md) | – | Every provider; claude.ai connectors only when you sign in with a Claude subscription |
| [Plugins and marketplaces](https://code.claude.com/docs/en/plugins/overview); taught in [Evaluate, trial and share a plugin](../../courses/real-world/docs/intermediate/lab-evaluate-and-share-a-plugin.md) | – | Every provider |
| [Channels](https://code.claude.com/docs/en/channels) | "Channels are in research preview." | A Claude subscription (Team and Enterprise once an admin turns them on) and the Console; not Claude Platform on AWS, Bedrock, Agent Platform or Foundry |
| [Dev containers](https://code.claude.com/docs/en/devcontainer) | – | Every provider |

## Parallel and unattended work

| Feature | Label | Who gets it |
|---|---|---|
| [Worktrees](https://code.claude.com/docs/en/worktrees); taught in [Parallel worktrees and real merges](../../courses/real-world/docs/advanced/lab-parallel-worktrees.md) | – | Every provider |
| [Dynamic workflows](https://code.claude.com/docs/en/workflows); taught in [Goals and saved workflows](../../courses/real-world/docs/advanced/lab-goals-and-workflows.md) | – | Every provider; on Pro, turn them on in `/config` |
| [Agent view](https://code.claude.com/docs/en/agent-view) | "Agent view is in research preview." | Every provider ([Settings and provider](https://code.claude.com/docs/en/agent-view#settings-and-provider)) |
| [Agent teams](https://code.claude.com/docs/en/agent-teams); taught in [Choose how to split the work](../../courses/real-world/docs/advanced/01-split-the-work.md) | "Agent teams are experimental and disabled by default." | Every provider |
| [Cross-session messaging](https://code.claude.com/docs/en/cross-session-messaging) | – | A Claude subscription; elsewhere between sessions on the same machine only |
| [Projects](https://code.claude.com/docs/en/claude-projects) | "Projects are in public beta on Pro, Max, and Ultra plans and rolling out gradually." | Pro, Max and Ultra; not yet Team or Enterprise |
| [`/loop` and session-scoped scheduled tasks](https://code.claude.com/docs/en/scheduled-tasks); taught in [Bound an unattended run](../../courses/real-world/docs/advanced/03-bound-an-unattended-run.md) | – | Every provider |
| [Cloud scheduled tasks](https://code.claude.com/docs/en/routines), formerly routines; taught in [Choose how to split the work](../../courses/real-world/docs/advanced/01-split-the-work.md) | "Scheduled tasks are in research preview." | Pro, Max, Ultra, Team and Enterprise |
| [Running Claude Code from scripts](https://code.claude.com/docs/en/headless); taught in [Script Claude Code with `claude -p`](../../courses/real-world/docs/advanced/lab-script-claude-code.md) and [Bound an unattended run](../../courses/real-world/docs/advanced/03-bound-an-unattended-run.md) | – | Every provider |
| [GitHub Actions](https://code.claude.com/docs/en/github-actions); taught in [Claude review on a pull request](../../courses/real-world/docs/advanced/lab-release-review.md) | – | A Claude subscription, the Console, Bedrock, Agent Platform and Foundry; not Claude Platform on AWS |
| [GitLab CI/CD](https://code.claude.com/docs/en/gitlab-ci-cd) | "Claude Code for GitLab CI/CD is currently in beta." | Every provider except Microsoft Foundry |

## Review and security

| Feature | Label | Who gets it |
|---|---|---|
| [Code Review](https://code.claude.com/docs/en/code-review) | – | Team and Enterprise |
| [Ultrareview](https://code.claude.com/docs/en/ultrareview) | "Ultrareview is a research preview feature." | A Claude subscription |
| [Security guidance plugin](https://code.claude.com/docs/en/security-guidance) | – | All plans; it needs Python 3.7 or later, and 3.10 or later for the agentic commit review and, on a third-party provider, for every model-backed review |
| [Claude Security](https://code.claude.com/docs/en/claude-security) | – | A paid plan, Anthropic API access or a third-party provider |

## Other

| Feature | Label | Who gets it |
|---|---|---|
| [Artifacts](https://code.claude.com/docs/en/artifacts) | – | Pro, Max, Ultra, Team and Enterprise, on the Anthropic API |
| [`/design` and `/slides` templates](https://code.claude.com/docs/en/artifacts#start-from-a-slides-design-or-docs-template) | "Templates are in beta." | On by default on Pro, Max, Ultra and Team; on Enterprise an Owner turns each template on |

---

<sub>Sources: [Feature availability](https://code.claude.com/docs/en/feature-availability) and each feature's linked page.</sub>

<sub>Up: [Reference](README.md)</sub>
