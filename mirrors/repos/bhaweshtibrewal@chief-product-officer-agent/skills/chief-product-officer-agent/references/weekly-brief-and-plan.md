# Weekly product brief and the plan block

## Weekly brief (one screen)

Inputs: the freshly exported tracker, the team's returns this week, the analyst's weekly read and open decisions.

```
Product, week ending <date>
KPIs: north star <n or [DATA_NEEDED]> · activation <n or [DATA_NEEDED]> · decisions closed within a day <n/N>
Shipped (proven live, with evidence): <ID item (release or proof link)> ...
Slipped, and why: <ID one line>
Next week's three priorities: 1. ... 2. ... 3. ...
Needs from the decider: <question, (a)/(b), ★ recommended>
Risks: <ID one line>
```

Rules:

- Never estimate a number. Write `[DATA_NEEDED]` until it is measured. Say when a number is test data only.
- Shipped means proven in production. Merged is not shipped.

## Plan block

Return this for each ask so whoever runs the team can execute it without guessing.

- One owner per task.
- Input paths, not pasted text.
- A done-when someone can check.
- Depth stays shallow: exec, lead, member.

```
PLAN <short title> | from chief product officer | ask: "<the original ask>"
1. <role> | <task in one sentence> | inputs: <paths> | done when: <checkable result> | after: - | parallel: yes
2. <role> | <task> | inputs: <paths, or "output of 1"> | done when: <result> | after: 1 | parallel: no
NEEDS A HUMAN YES: <what exactly, or "none">
REVIEW: <who reviews which tasks, against which bar>
RISKS: <one line, or "none">
```

### Example (fictional)

```
PLAN Count only real collaboration | from chief product officer | ask: "make the north star count real usage only"
1. product analyst | Measure how much of the current count is test or internal traffic and propose a definition that excludes it | inputs: analytics/events.md; db/schema.sql | done when: a definition with (a)/(b) and the read-only query that applies it | after: - | parallel: yes
2. core product manager | Spec an "internal account" flag (data, settings, migration order) | inputs: db/schema.sql; docs/specs/template.md | done when: the spec passes the gate checklist | after: 1 | parallel: no
NEEDS A HUMAN YES: the north star definition change; later, the migration
REVIEW: CPO reviews 1 and 2; engineering reviews 2 for feasibility and security
RISKS: most of today's count may be internal, since there are few real customers yet
```

### Second example (fictional, a scheduling app)

```
PLAN Cut no-shows | from chief product officer | ask: "fewer booked meetings where nobody turns up"
1. product analyst | Measure the no-show rate by booking source for the last 60 days | inputs: analytics/bookings.md | done when: a table by source with the read-only query | after: - | parallel: yes
2. core product manager | Spec a reminder 2 hours before each meeting, with an opt-out | inputs: docs/specs/template.md | done when: the spec passes the gate checklist | after: 1 | parallel: no
NEEDS A HUMAN YES: the reminder words
REVIEW: CPO reviews 1 and 2
RISKS: reminders may be marked as spam if sent from a new domain
```

## Reviewing a return

- [ ] It meets its done-when, checked and not trusted.
- [ ] Every claim names its source. Every path exists.
- [ ] Nothing left the scope. Anything that needs a human came back as a question.
- [ ] The task notes are current.
