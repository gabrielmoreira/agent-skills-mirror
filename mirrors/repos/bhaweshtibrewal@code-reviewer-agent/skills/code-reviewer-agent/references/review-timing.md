# Review timing: before merge or after ship

Speed comes from shipping ordinary work fast and reviewing it once. Safety comes from never doing that for the few
areas where a mistake is expensive. This file says which is which. Treat the table as a default. A team can move any
row to "before merge" in its own rules.

## The table

| Change touches | When the review runs | What still runs before merge |
|---|---|---|
| Anything a user can feel: a screen, a flow, an email, speed, data they see | Before release | Tests, type check, one independent look by someone who did not build it |
| Internal work with no effect on users: refactors, docs, tests | After it ships, in the background | Builder's own touched tests and type check |
| Auth, sessions, permissions, secrets, input from users | Before merge | Tests, type check, security specialist |
| Prices, plans, charges, refunds, metering | Before merge | Tests, type check, money specialist, owner's yes |
| Schema or data migrations | Before merge | Tests, a rollback step, data specialist |
| Legal or policy words | Before merge | Legal specialist on the words |

Use `python3 scripts/review_tools.py triggers change.diff` to see which rows a diff hits. One hit moves the whole
change to "before merge".

## How a background review closes

1. The reviewer gets the merged diff (`git diff <before>..<after>`), the goal and the threat model, the same as any
   review.
2. Findings use the normal format and severities.
3. A Critical becomes the next piece of work at once. It may mean a rollback.
4. Majors and Minors become one fix round, then follow-ups. A fix for a Critical or a Major is checked again by
   someone other than the fixer. Minor fixes are not.

## Decision rules

- When unsure whether a row applies, treat it as applying.
- A small fix to a sensitive area is still sensitive. Size does not move a change out of the table.
- Shipping first never skips the builder's own checks. Untested work does not ship.
- Record which timing was used in the verdict line, for example `SAFE TO MERGE (background review)`.

## Optional second reviewer

- For whole-repo questions, a second reviewer from a different model family may run beside the main one, read-only
  or in plan mode inside a sandbox, if the team allows it (`second_reviewer`).
- Never use it for secrets, legal words or money.
