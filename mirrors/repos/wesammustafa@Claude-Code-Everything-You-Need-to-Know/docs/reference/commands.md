<a id="slash-commands--cheatsheet"></a>
# Commands by level

<sub>Verified against Claude Code v2.1.311 (stable) on 2026-12-04</sub>

The built-in commands and `claude` command-line forms the course uses, grouped by the level that teaches them. It is not the full list: the official [commands reference](https://code.claude.com/docs/en/commands#all-commands) has every command and its options, the [CLI reference](https://code.claude.com/docs/en/cli-reference#cli-flags) has the command-line flags, and typing `/` in a session shows the commands available to you.

<a id="common-built-in-slash-commands"></a>
## Beginner

- `/status`: your version, model, account and connectivity. [Start Claude Code and check what it tells you](../../courses/real-world/docs/beginner/01-start-and-check.md)
- `/exit`: end the session. [Start Claude Code and check what it tells you](../../courses/real-world/docs/beginner/01-start-and-check.md)
- `/plan`: enter plan mode from the prompt, optionally with the task. [Give Claude a clear job](../../courses/real-world/docs/beginner/02-give-claude-a-clear-job.md)
- `/context`: how full the context window is, as a colored grid. [Steer, undo and start fresh](../../courses/real-world/docs/beginner/04-steer-undo-and-start-fresh.md)
- `/clear`: start a new conversation with empty context. [Steer, undo and start fresh](../../courses/real-world/docs/beginner/04-steer-undo-and-start-fresh.md)
- `/compact`: summarize the conversation so far to free context. [Steer, undo and start fresh](../../courses/real-world/docs/beginner/04-steer-undo-and-start-fresh.md)
- `/rewind`: go back to an earlier point in the conversation, the code, or both ([Checkpointing](https://code.claude.com/docs/en/checkpointing)). [Steer, undo and start fresh](../../courses/real-world/docs/beginner/04-steer-undo-and-start-fresh.md)
- `/resume`: pick up an earlier conversation ([Manage sessions](https://code.claude.com/docs/en/sessions)). [Steer, undo and start fresh](../../courses/real-world/docs/beginner/04-steer-undo-and-start-fresh.md)
- `/diff`: review the changes in your working tree, including Claude's edits. [Hand it over: show it is ready](../../courses/real-world/docs/beginner/05-hand-it-over.md)

## Intermediate

- `/init`: write a starting `CLAUDE.md` for the project. [Decide what Claude should remember](../../courses/real-world/docs/intermediate/01-decide-what-to-remember.md)
- `/memory`: edit `CLAUDE.md` files and manage auto memory. [Decide what Claude should remember](../../courses/real-world/docs/intermediate/01-decide-what-to-remember.md)
- `/doctor`: check your setup; `/doctor prompt-audit` checks your instruction files. [Decide what Claude should remember](../../courses/real-world/docs/intermediate/01-decide-what-to-remember.md)
- `/skills`: list the skills available in this session. [Turn a repeated job into a skill](../../courses/real-world/docs/intermediate/02-turn-a-repeated-job-into-a-skill.md)
- `/permissions`: manage allow, ask and deny rules. [Decide what each part may touch](../../courses/real-world/docs/intermediate/03-decide-what-each-part-may-touch.md)
- `/sandbox`: turn the sandbox on or off. [Decide what each part may touch](../../courses/real-world/docs/intermediate/03-decide-what-each-part-may-touch.md)
- `/mcp`: manage MCP server connections and sign-ins. [Connect an outside tool when it earns its place](../../courses/real-world/docs/intermediate/05-connect-an-outside-tool.md)
- `/model`: switch the model and save it as your default; for models that support it, the left and right arrow keys adjust effort. [Model and effort, one variable at a time](../../courses/real-world/docs/intermediate/lab-model-and-effort.md)
- `/effort`: set the effort level. [Model and effort, one variable at a time](../../courses/real-world/docs/intermediate/lab-model-and-effort.md)
- `/hooks`: see which hooks are configured. [Hooks that fail closed](../../courses/real-world/docs/intermediate/lab-hooks-fail-closed.md)
- `/plugin`: browse, install and manage plugins. [Evaluate, trial and share a plugin](../../courses/real-world/docs/intermediate/lab-evaluate-and-share-a-plugin.md)

## Advanced

- `/tasks`: view and manage background work in this session, including subagents that have finished. [Choose how to split the work](../../courses/real-world/docs/advanced/01-split-the-work.md)
- `/usage`: the session's cost, your plan's usage limits and activity stats. [Choose how to split the work](../../courses/real-world/docs/advanced/01-split-the-work.md)
- `claude --worktree <name>` (`-w`): start a session in an isolated git worktree at `.claude/worktrees/<name>` ([CLI reference](https://code.claude.com/docs/en/cli-reference#cli-flags)). [Parallel worktrees and real merges](../../courses/real-world/docs/advanced/lab-parallel-worktrees.md)
- `/workflows`: watch, pause, resume and save dynamic workflows. [Goals and saved workflows](../../courses/real-world/docs/advanced/lab-goals-and-workflows.md)
- `/goal <condition>`: keep Claude working across turns until the condition is met; `/goal clear` removes it. [Goals and saved workflows](../../courses/real-world/docs/advanced/lab-goals-and-workflows.md)
- `claude -p "<prompt>"`: run one prompt without the interactive interface, print the answer and exit; a script adds `--output-format json`, a permission mode such as `--permission-mode dontAsk`, `--allowedTools` for what may run without a prompt, and `--max-turns` ([CLI reference](https://code.claude.com/docs/en/cli-reference#cli-commands)). [Script Claude Code with `claude -p`](../../courses/real-world/docs/advanced/lab-script-claude-code.md)
- `/install-github-app`: install the Claude GitHub App for a repository, with optional workflow and secret setup. [Claude review on a pull request](../../courses/real-world/docs/advanced/lab-release-review.md)

Also in the course: `claude agents` ([Choose how to split the work](../../courses/real-world/docs/advanced/01-split-the-work.md)); `/loop` and `/schedule` ([Bound an unattended run](../../courses/real-world/docs/advanced/03-bound-an-unattended-run.md)).

<a id="custom-slash-commands-skills"></a>
## Your own commands

A command you write yourself is a skill: a `SKILL.md` file in `.claude/skills/<name>/`, or a Markdown file in `.claude/commands/`, the older format ([Extend Claude with skills](https://code.claude.com/docs/en/skills)). The Intermediate lesson [Turn a repeated job into a skill](../../courses/real-world/docs/intermediate/02-turn-a-repeated-job-into-a-skill.md) teaches them.

## Shortcuts and cheat sheets

- [Interactive mode](https://code.claude.com/docs/en/interactive-mode): keyboard shortcuts, input modes and interactive features.
- [Claude Code cheatsheet](https://support.claude.com/en/articles/14553413-claude-code-cheatsheet): the commands and shortcuts worth learning first.

---

<sub>Sources: [Commands](https://code.claude.com/docs/en/commands) · [CLI reference](https://code.claude.com/docs/en/cli-reference) · [Checkpointing](https://code.claude.com/docs/en/checkpointing) · [Manage sessions](https://code.claude.com/docs/en/sessions) · [Extend Claude with skills](https://code.claude.com/docs/en/skills) · [Interactive mode](https://code.claude.com/docs/en/interactive-mode) · [Claude Code cheatsheet](https://support.claude.com/en/articles/14553413-claude-code-cheatsheet)</sub>

<sub>Up: [Reference](README.md)</sub>
