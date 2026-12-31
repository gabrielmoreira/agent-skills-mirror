# Worked example (invented)

A small shop asks: "Add order export to CSV and PDF, plus a usage note in the help pages. It must ship today."

## 1. Size

Three areas (web app, PDF service, help pages) and a deadline. Size **L**. One line to the user: "Size L: three areas,
so a short plan, two waves, one review."

## 2. Plan file (`plan.txt`)

```text
GOAL: orders can be exported as CSV and PDF, with a help page
E1 | owner: web-builder | writes: web/orders/export.ts, web/orders/export.test.ts | needs: - | done: `npm test -- export` passes
E2 | owner: pdf-builder | writes: services/pdf/orders.py, tests/pdf/test_orders.py | needs: - | done: `pytest tests/pdf -q` passes
E3 | owner: docs-writer | writes: help/orders-export.md | needs: E1, E2 | done: help/orders-export.md exists
E4 | owner: reviewer | writes: none | needs: E1, E2, E3 | done: review/findings.md exists
GATES: none
```

## 3. Check

```text
$ python3 scripts/plan_check.py check plan.txt
PASS
wave 1: E1, E2
wave 2: E3
wave 3: E4
```

A first draft had `E3 ... done: docs look good`. The checker failed it as vague. The fix named the file.

## 4. Run

- Wave 1: E1 and E2 launch in one message, each in its own worktree.
- E2 hands back first: `STATE: done`, two commits, `FAILED-APPROACHES: none`.
- E1 hands back: `STATE: done`, `FAILED-APPROACHES: a streaming writer broke on empty tables; switched to a buffer`.
- Wave 2: E3 gets both note paths. Wave 3: one reviewer finds one issue (no header row on empty exports). One fix
  round, tests green.

## 5. Report up

```text
Shipped: CSV and PDF order export plus the help page, on branch orders-export.
Left: nothing.
Needs a person: none.
```
