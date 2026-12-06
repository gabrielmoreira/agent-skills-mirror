---
name: training-credits
description: Checks staff professional development records against a yearly credit target (input.json with target, onlineLimit, mandatory, courses, staff and completions) and writes training-status.csv and team-summary.json with each person's credits and met, short or mandatory-missing status. Use when asked who has reached a training or CPD credit target, or to summarise training compliance by team.
---

# Training credits

Check every person in `input.json`. Write exactly two files beside it, `training-status.csv` and `team-summary.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Each course counts once per person**, however many times they completed it.
2. **Online limit:** add up the person's online credits; at most `onlineLimit` of them count. Classroom credits always count in full.
3. **Credits** = counted online credits + classroom credits. The mandatory course's credits count like any other course's; if it is an online course, its credits are online credits and fall under `onlineLimit` too.
4. **Status**, checked in this order:
   - did not complete the `mandatory` course → `mandatory-missing` (even if their credits reach the target, and even if they are short);
   - credits ≥ `target` → `met` (exactly the target is met);
   - otherwise → `short`.

## Output

`training-status.csv` has the header `name,team,credits,status` and one row for **every** person in `staff`, including people with no completions (credits 0, and they are `mandatory-missing`). Rows are sorted by team in ascending ASCII order, then by name in ascending ASCII order.

`team-summary.json` is a JSON array with one object per team that has staff, teams in ascending ASCII order, each with exactly the keys `team`, `staff` (people in the team) and `met` (how many have status `met`).

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

For each person:

1. List the distinct courses they completed.
2. Total the online ones, cut that total to `onlineLimit` if it is larger, then add the classroom ones.
3. Check the mandatory course first, then compare with the target.

Then sort the rows, and count staff and `met` per team.
