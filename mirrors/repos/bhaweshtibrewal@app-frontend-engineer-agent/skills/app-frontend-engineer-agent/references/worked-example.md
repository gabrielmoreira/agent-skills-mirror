# Worked example: card FE-12, team members screen

Invented company, invented numbers. It shows one full loop from card to hand-back.

## The card

```text
FE-12 Team members screen
Goal: admins see every member, their role and last active date. Admins can change a role.
Design source: design file, frame "Team / List"
Write list: app/team/page.tsx, app/team/members-table.tsx, app/team/members-table.test.tsx
Done when: list loads from GET /api/team/members, role change calls PATCH /api/team/members/:id, all states built
Tests: npm run typecheck, npx vitest run app/team
```

## Start

- Searched for "Table" in components/: found `DataTable` with sorting. Reused it.
- Searched for "RoleSelect": none. Used the `Select` primitive with three options.
- Stop signs: role change touches permissions. The route already enforces it on the server and the card only calls
  it. Not a stop sign. Noted in the hand-back.

## State matrix

| State | What shows | Test |
|---|---|---|
| Loading | 6 skeleton rows | slow mock |
| Empty | "Only you so far" plus Invite button | empty mock |
| Error | message plus Retry | 500 mock |
| Partial | n/a, one request | none |
| Success | table of members | role-based assertions |
| No permission | read-only table, role column as text | viewer session |
| Offline | banner, role change disabled with a reason | offline mock |

## Hand-back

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
