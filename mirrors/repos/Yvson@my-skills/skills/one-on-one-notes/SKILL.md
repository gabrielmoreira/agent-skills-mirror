---
name: one-on-one-notes
description: Prepare 1:1 notes — wins, challenges, feedback to give/receive, growth goals, and topics to raise — from recent work or raw notes. Use when the user asks to "prepare for my 1:1", "1:1 notes", "what to discuss with my manager", or wants talking points for a one-on-one meeting.
metadata:
  namespace: meetings
  topic: one-on-one-notes
---

# 1:1 Notes

Prepare structured talking points from recent work (commits, PRs, session summaries) or the user's raw notes. Output **only** the Markdown notes.

## Format

```markdown
## 1:1 — <YYYY-MM-DD>

### Wins
- <accomplishment with evidence: PR/issue/metric>

### Challenges
- <difficulty + what I tried + what I need>

### Feedback
- **To give:** <specific, kind, actionable>
- **To ask for:** <specific feedback I want on my work>

### Growth
- <goal + next step + support needed>

### To discuss
- <decision, unblock, or question for the manager>
```

## Rules

- **Evidence over feelings:** wins cite PRs, issues, or metrics; challenges cite what was tried before asking for help.
- **Feedback is specific and kind:** situation → behavior → impact → request. Never vague ("be more proactive") and never a surprise — flag sensitive items as "raise verbally" instead of writing them cold.
- **Ask for feedback explicitly:** name the work and the question ("Was my RFC scope right?"), don't wait to be asked.
- **Growth goals are next-step sized:** one goal, one concrete next action, one support ask. No laundry lists.
- Omit empty sections. Keep it to ~1 page. No preamble.
- Derive facts from git/session evidence; `<TODO>` placeholders for unknowns — never invent accomplishments or feedback.
