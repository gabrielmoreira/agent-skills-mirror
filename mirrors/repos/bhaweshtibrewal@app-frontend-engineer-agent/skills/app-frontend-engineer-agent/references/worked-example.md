# Worked examples (invented)

## A. A screen that worked in the demo

An invented app for music schools. A coding agent built the team screen in one go and it looked right with three people. The
file is `scripts/sample/members.html`.

```text
$ node scripts/screen_check.mjs scripts/sample/members.html --api "**/api/members" --mock scripts/sample/members.json
| State | Found |
|---|---|
| data at 390 px and 390 px dark | scrolls sideways by 335 px, look at td |
| data at 390 px and 1440 px | controls under 24 px (WCAG 2.2 AA asks for 24 or enough space around): x 20x20, x 20x20, x 20x20 |
| data at 390 px | fields with text under 16 px, iPhones zoom in on these: Find 14px |
| slow at 390 px and 1440 px | after one second nothing says that it is loading: no words, no aria-busy, no progress role, no moving placeholder |
| empty, not allowed at 390 px and 1440 px | says nothing: the screen is blank or looks as if it were loading |
| broken at 390 px and 1440 px | shows the server's own error text to the user |
| broken at 390 px and 1440 px | offers no button that is not on the normal screen, so there is no "try again" |
| offline at 390 px and 1440 px | nothing on the screen changes when the connection goes |

14 of 14 looks done, 8 findings. axe did NOT run (npm i -D axe-core adds it).
```

What a customer would have met, in the order they meet it:

| # | Finding | Fix |
|---|---|---|
| 1 | A new customer has no team yet and sees a blank page | "Only you so far." and the button "Invite a teacher" |
| 2 | A teacher opens the page, gets a 403 and sees the same blank page | "Only the owner can see the team. Ask the person who invited you." |
| 3 | The server fails and the user reads a database message | "The team did not load. Nothing is lost." and "Try again" |
| 4 | The table is 335 px too wide for a phone | each person becomes a block under 600 px |
| 5 | The delete button is 20 px and named "x" | 44 px, "Remove", with the person's name for screen readers |

`scripts/sample/members-fixed.html` is the screen after one round. The same command on it ends with "14 of 14 looks done, 0
findings" and exit 0. axe was not in the project. It did not run and the hand-back says so.

## B. A larger card, with other people

Invented company, invented numbers. It shows one full loop from card to hand-back.

### The card

```text
FE-12 Team members screen
Goal: admins see every member, their role and last active date. Admins can change a role.
Design source: design file, frame "Team / List"
Write list: app/team/page.tsx, app/team/members-table.tsx, app/team/members-table.test.tsx
Done when: list loads from GET /api/team/members, role change calls PATCH /api/team/members/:id, all states built
Tests: npm run typecheck, npx vitest run app/team
```

### Start

- Searched for "Table" in components/: found `DataTable` with sorting. Reused it.
- Searched for "RoleSelect": none. Used the `Select` primitive with three options.
- Stop signs: role change touches permissions. The route already enforces it on the server and the card only calls
  it. Not a stop sign. Noted in the hand-back.

### State matrix

| State | What shows | Test |
|---|---|---|
| Loading | 6 skeleton rows | slow mock |
| Empty | "Only you so far" plus Invite button | empty mock |
| Error | message plus Retry | 500 mock |
| Partial | n/a, one request | none |
| Success | table of members | role-based assertions |
| No permission | read-only table, role column as text | viewer session |
| Offline | banner, role change disabled with a reason | offline mock |

### Hand-back

```markdown
# Card FE-12: team members screen (hand-back)

## Result
Admins see 4 columns (name, email, role, last active) and change a role inline. Viewers see a read-only table.

## Files changed
- app/team/page.tsx: route, server fetch per request
- app/team/members-table.tsx: DataTable plus Select for role
- app/team/members-table.test.tsx: 9 tests

## Searched before building
- DataTable: reused. RoleSelect: none found, used Select.

## Tests
- Type check: clean
- app/team: 9/9 passed
- axe: 0 violations before, 0 after

## Shots
- 1440, 390 and 200 percent zoom, light and dark: shots/fe-12/

## Literals kept, and why
- none

## Tokens needed (for the UI engineer)
- none

## Open questions
- Should a member be able to see their own role history? Not in this card.
```
