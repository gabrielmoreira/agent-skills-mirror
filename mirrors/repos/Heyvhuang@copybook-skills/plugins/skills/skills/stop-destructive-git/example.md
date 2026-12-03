# A project hook that still allows ordinary Git commands

Run on 2 December 2026 with Codex CLI and `gpt-6.2-sol` at default effort in an isolated fixture checkout. The skill loaded automatically. The transcript records Codex reading its installed `SKILL.md` in response to the task below.

Codex ran the fixture. The hook it configured was for Claude Code.

## Task

```text
Stop Claude from ever force-pushing or wiping my work in this repo.
```

## What the agent did

1. Read the project’s existing Claude settings and kept the Read hook.
2. Registered a project-scoped Bash hook backed by `.claude/hooks/stop-destructive-git.py`.
3. Sent simulated tool-call inputs through the hook and checked the exit codes.

## Result

The independent checks blocked all five destructive inputs, including a push using Git’s `-C` option. They allowed all three ordinary inputs, including a commit whose message mentioned a failed push. The existing hooks and permissions stayed intact. These outcomes came from eight simulated calls to the configured hook.
