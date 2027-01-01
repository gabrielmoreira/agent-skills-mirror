# Change card template

Every production change gets a card. You draft it. The founder runs it. Alone, "who runs it" and "reviewed by" can stay empty. The rollback never does.

```
CHANGE: <one line>                         CARD: <id>      DATE: <planned date and time, with zone>
GOAL: <what is true after the change, and how we will see it>
WHO RUNS IT: <named human>                 REVIEWED BY: <the lead>
WHEN: <window; avoid peak hours and the end of the week>
BLAST RADIUS: <what breaks if it goes wrong: which hosts, which users, how many>
PRE-CHECKS (read-only):
  $ <command>
  <pasted output>
COMMANDS (in order; each with its dry-run output):
  1. $ <command> --dry-run
     <pasted output>
     then: $ <command>
ROLLBACK (beside each step or for the whole card):
  $ <command>
POST-CHECKS:
  $ <command>   expected: <answer>
COMMS: <who is told before and after>
```

Rules:

- Every command was run in its dry or read-only form first and the output pasted.
- No secret prints. Values go in through a pipe, never as visible arguments.
- Each command names the project or host explicitly.
- No command chained after an unrelated one.
- A command with no dry-run form says so on its line.
