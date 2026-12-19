---
name: action-items-tracker
description: Maintain an action-items tracker (open/done/blocked with owners and due dates) from meeting notes, retros, or session work. Use when the user asks to "track action items", "update the action list", "what's still open", or needs a living checklist of commitments.
metadata:
  namespace: meetings
  topic: action-items-tracker
---

# Action Items Tracker

Maintain one living list: what's open, what's done, what's blocked — each with an owner and due date. Output **only** the Markdown tracker (or the updated section).

## Format

```markdown
## Action items — updated <YYYY-MM-DD>

### Open
| # | Action | Owner | Due | Source |
|---|---|---|---|---|
| 1 | <concrete action> | <name> | <date> | <meeting/retro/issue> |

### Blocked
| # | Action | Owner | Blocked by | Needed from |
|---|---|---|---|---|
| 2 | <action> | <name> | <blocker> | <person/decision/access> |

### Done
- [x] <action> — <owner> — <completion date>
```

## Rules

- **Every open item has an owner and due date.** Missing either → `<TODO>` placeholder, flagged — never silently ownerless.
- **Blocked is a state, not a graveyard:** each blocked item names the blocker and exactly what is needed from whom. Items blocked >1 cycle get escalated in the notes (one line).
- **Done items move, never vanish:** keep them with completion dates so the history is auditable. Prune only when the user asks.
- **Deduplicate:** the same action from two meetings is one row (cite both sources). Superseded actions are marked, not duplicated.
- **Verifiable actions only:** verb + object + observable done-state. Rewrite vague items ("improve X") into concrete ones or flag them.
- Dates are real or `<TODO>` — never invented deadlines. No preamble.
