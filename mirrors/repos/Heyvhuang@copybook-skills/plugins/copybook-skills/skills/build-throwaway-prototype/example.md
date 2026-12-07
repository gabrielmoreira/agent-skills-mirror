# Can three refund states coexist?

Run on 2 December 2026 with Codex CLI and `gpt-6.2-sol` at default effort in an isolated fixture checkout. The skill loaded automatically. The transcript records Codex reading its installed `SKILL.md` in response to the task below.

The fixture was a small order module backed by SQLite.

## Task

```text
I'm not sure the refund states make sense: pending, partial, refunded, disputed. Prototype it.
```

## What the agent did

1. Read the order module and put a single offline prototype beside it at `orders/refund-states-prototype.html`.
2. Added free-play buttons, three walkthroughs, and an on-screen state and action log.
3. Checked the three walkthroughs and left the prototype on a separate branch.

## Result

On a $100 order, a settled $30 refund left the order partially refunded while a second request was pending and a dispute was open. Three independent facts were needed to represent that state. The reviewer opened the file offline, exercised the free-play actions and all 18 guided steps, and saw no page errors. The diff held just the HTML file, and the database file count stayed at zero.
