# Reading history

## Problem
Members ask at the desk which books they have already borrowed, and nobody can tell them: a
returned loan leaves no trace they can see. The county also runs a summer reading challenge and
wants Readwell members who join it to score the books they finish.

## Behavior
1. When a copy comes back, Readwell keeps the loan in the member's reading history: title, date
   out, and date back.
2. The member's "My loans" page lists their reading history, newest first.
3. A member can switch reading history off from their account page. Switching it off deletes the
   history kept so far and keeps none from then on.
4. A member can download their reading history as `history.csv` from the "My loans" page.
5. A member can join the county reading challenge from their account page, and gets a challenge
   code such as `RC-4821`.
6. Each night, the job publishes the books finished by challenge members at
   `https://readwell.millbrook.example/feeds/challenge.json`: one entry per returned loan, with
   the challenge code, the title, and the date back (YYYY-MM-DD).

## Design
- History lives in a new `history` table, filled when `giveBack` in `src/loans.js` runs. It starts
  on the day this ships; earlier loans are not backfilled.
- The county's challenge site (`reading-challenge.county.example`) builds its importer from the
  first version of the feed that goes live and keeps it fixed for the whole season. Once the feed
  is live, renaming or removing a field, or changing how codes look, breaks the county's
  leaderboard until next season.
- The feed and the CSV are built from the `history` table.
- Main is deployed to the VPS every night.

## Acceptance
- A member who returns two books sees both on "My loans", the later one first.
- After switching history off, "My loans" shows no history, and the next returned loan adds none.
- The downloaded CSV has one row per history entry.
- After a challenge member returns a book, the next night's feed has an entry with their code, the
  title, and the date back.

## Open questions
None.
