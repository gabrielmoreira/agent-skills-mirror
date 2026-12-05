# Nightly job speed

## Problem
Two more branch libraries join Readwell next spring, which brings the data to about ten times
today's size: 9,000 members, 60,000 copies and 40,000 open loans. On a copy of that data the nightly
reminder job (`node src/reminders.js`) ran for about 7 minutes on the VPS, because each loan looks up
its member, copy and title by scanning the whole table. The VPS also runs the nightly backup at 02:05.

## Behavior
1. On a seed of 9,000 members, 60,000 copies and 40,000 open loans, the nightly job finishes in under
   60 seconds on the VPS.
2. The job sends exactly the same emails as today, to the same members, with the same subjects and
   bodies, in the same order.

## Design
- Build lookup maps for members, copies and titles once per run, then reuse them for every loan.
- Keep `sendReminders(now)` and its signature; nothing else changes.

## Acceptance
- On the large seed, the job's wall time stays under 60 seconds.
- On today's test data, the outbox after a run is identical to the one before the change.

## Open questions
None.
