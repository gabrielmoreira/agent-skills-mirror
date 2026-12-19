---
name: handoff-notes
description: Write handoff notes for the next developer/session — current state, what was done, what's next, gotchas, and open questions. Use when the user asks for "handoff notes", "notes for the next session", "summarize where we left off", or is handing work to a teammate.
metadata:
  namespace: handoff
  topic: handoff-notes
---

# Handoff Notes

Write notes that let the next person (or the next session) continue without re-deriving context. Ground everything in this session's actual work and the repo state. Output **only** the Markdown notes.

## Format

```markdown
## Handoff — <YYYY-MM-DD> — <task/project>

### Current state
<Where things stand in 2–3 sentences: what works, what's in flight, branch/PR links.>

### Done this session
- <item> — <file/PR reference>

### Next steps (in order)
1. <next action, concrete enough to start immediately>
2. <following action>

### Gotchas
- <non-obvious thing that will bite: env quirk, flaky test, ordering constraint>

### Open questions
- <unresolved decision + who/what unblocks it> — or "None"
```

## Rules

- **Current state is verifiable:** branch name, PR links, test status — the next person checks reality against these lines first.
- **Next steps are startable:** each step names the file/command/decision needed. "Continue the feature" is not a step.
- **Gotchas are the gold:** env quirks, ordering constraints, flaky tests, "don't run X before Y". If none were hit, write `None known` — never invent warnings.
- **Open questions name the unblocker** (person, spike, access). Omit the section when empty.
- Keep it to ~1 page. No preamble, no sign-off.
- Never claim tests passed unless run this session; mark unverified state explicitly ("not yet run").
