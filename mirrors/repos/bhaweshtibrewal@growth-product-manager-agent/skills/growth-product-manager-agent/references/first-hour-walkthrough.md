# First-hour walk-through

Run it before any first-hour change ships and on launch day.

## Setup

- A fresh account on the live product, created the way real users create one. Do not switch off production
  protections such as bot checks to make it easier.
- Two widths: desktop (about 1440 px) and phone (about 390 px).
- Delete test accounts afterwards, and keep a list of them so analytics can exclude them.

## Seats

Walk it as each seat that matters. A typical pair:

1. **The new owner:** sign up, set up the account, accept terms, connect or create the first thing of value, reach
   the home screen, create the first project, invite someone.
2. **The invited user:** open the invite, understand who invited them and why, accept what they are agreeing to,
   arrive in the shared space.
3. **Together:** do the core action across the two seats, the one your activation definition counts.

## One row per step

```
First hour, <date>, build <commit or version>, widths 1440 + 390
| # | Step | Seat | What they saw (screenshot) | Broke or confused | Severity S1-S3 | Owner |
| 3 | Create a project | Owner | shots/03-390.png | the terms link opened in the same tab and lost the form | S2 | frontend lead |
Verdict: ready / not ready for <release>, because <the S1 and S2 rows>
```

## Severity

- **S1:** blocks the step. Loses data or money. Shows the wrong account's data.
- **S2:** misleads. Needs outside knowledge. Loses work.
- **S3:** friction or cosmetic.

## Things that are always defects

- A step that needed knowledge the screen did not give.
- A dead end with no next action.
- A form that loses input on a side trip.
- An empty state with no first step.
- Asking for something before the user knows why it is needed.
