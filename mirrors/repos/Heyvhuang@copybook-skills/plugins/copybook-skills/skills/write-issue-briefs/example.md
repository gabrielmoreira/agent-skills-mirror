# One ready ticket in a six-item inbox

Run on 2 December 2026 with Codex CLI and `gpt-6.2-sol` at default effort in an isolated fixture checkout. The skill loaded automatically. The transcript records Codex reading its installed `SKILL.md` in response to the task below.

The local inbox held five issues and one outside pull request.

## Task

```text
Go through the issues and the outside PR in our local inbox. Triage the backlog and write tickets for the agent for anything ready.
```

## What the agent did

1. Checked the issue history and linked #21 and #22 to their closed originals.
2. Ran both reported bug commands. The label command printed `MAPLE` for the input ` Maple `. The two-item count command returned the expected `2`.
3. Asked for one example of the export wanted in #23 and left the outside PR waiting for its patch. Wrote the one ready ticket at `inbox/tickets/24.md`.

## Result

The ticket names `pack.py`, expects the label `Maple` and includes the check that failed on the current code.

```sh
test "$(python3 pack.py label ' Maple ')" = Maple
```

The question recorded for #23 was “What exact export output should the tool produce for one representative input?”
