---
name: stop-departure-board
description: Fills in a bus stop departure board (input.json with now and departures of route, to, due, lateMin) and writes board.csv. Use when asked what a bus stop's live screen should show.
---

# Stop departure board

Read `input.json` and write exactly one file beside it, `board.csv`. Do not change `input.json` and do not leave any other files behind.

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

## Rules

1. **Cancelled** departures (`lateMin` null) are never shown and do not use up any of a route's places.
2. **Expected time** = `due` + `lateMin` minutes. Use the expected time for everything below, never the due time.
3. A departure is coming when its expected time is **at or after** `now` (exactly `now` is shown).
4. Each route shows at most its **two** soonest coming departures (by expected time).
5. **Order** the rows by expected time, earliest first; rows with the same expected time go by route number, smaller first.

## board.csv

Header `route,to,expected`; `expected` is HH:MM. Show as many rows as the rules give (there is no overall limit).

## Steps

1. Cross out cancelled departures.
2. Write each remaining departure's expected time; cross out those before `now`.
3. For each route keep the two earliest.
4. Order and write the rows.
