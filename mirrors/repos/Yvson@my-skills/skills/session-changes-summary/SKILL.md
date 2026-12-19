---
name: session-changes-summary
description: Summarize all changes made in the current session (files edited, decisions, tests run) as a Kanban/issue comment. Use when the user asks to "summarize this session", "comment on the Kanban issue", "post a progress update", or wants a session recap for a GitHub issue/project board.
metadata:
  namespace: session
  topic: changes-summary
---

# Session Changes Summary (Kanban Comment)

Write a concise progress comment covering everything done **in this session** — for pasting into a GitHub issue, project-board card, or Kanban ticket. Output **only** the Markdown comment.

## Gather the facts first

- List files created/edited/deleted in this session (session file history or `git status`/`git diff --stat`).
- Note decisions made, commands/tests run and their outcomes, and anything left unfinished or blocked.
- Never claim a test passed unless it was actually run in this session.

## Output format

```markdown
## Session update — <YYYY-MM-DD>

**Done**
- <completed item, with file/area reference>

**Changed**
- `<path>` — <what changed and why, one line>

**Verified**
- <test/build/lint command> — <pass/fail + count>

**Next / blocked**
- <remaining step, or blocker + what is needed>
```

## Rules

- **Done** = finished and verified. **Changed** = files touched (group by area when there are many; one line per file or per logical change). **Verified** = only commands actually executed, with real results. **Next/blocked** = honest remainder; omit the section when nothing remains.
- Omit empty sections. Keep the whole comment under ~30 lines; link files as `[name](/absolute/path)` when paths are known.
- Lead with outcomes, not activity: "Added X so Y works" beats "Worked on X".
- Mention decisions with their rationale in one clause ("chose Zod over Yup because …").
- No preamble, no sign-off. The comment must be paste-ready as-is.
