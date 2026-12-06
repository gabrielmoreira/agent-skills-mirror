---
name: room-requests
description: Decides which meeting room requests can be confirmed (input.json with requests of {ref, room, start, end} in the order received), writing room-schedule.csv with the confirmed bookings and declined.json with the refs that clash. Use when asked to confirm, schedule or check clashes between meeting room booking requests.
---

# Room requests

Decide every request in `input.json`. Write exactly two files beside it: `room-schedule.csv` and `declined.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **First come, first served:** decide the requests one at a time, **in the order they are listed** (the order received), not by start time.
2. **Clash:** two bookings of the **same room** clash when their times overlap.
   - Back-to-back is fine: a booking may start exactly when another ends (10:00–11:00 and 11:00–12:00 do not clash).
   - Different rooms never clash.
3. A request is **declined** if it clashes with a booking already **confirmed**. Otherwise it is confirmed.
4. **Declined requests block nothing:** a later request is only checked against confirmed bookings.

## Outputs

- **room-schedule.csv:** the header `room,start,end,ref`, with one row per confirmed booking. Sort rows by room name, then by start time within a room.
- **declined.json:** a JSON array of the declined refs, in the order the requests were received (not sorted by ref), for example `["Q15", "Q11"]`. Write `[]` if none.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Keep a list of confirmed bookings per room.
2. For each request in order, compare it with that room's confirmed bookings. They overlap when new start < existing end **and** existing start < new end.
3. Confirm or decline the request, then move to the next one.
4. Sort the confirmed list by room, then start, and write both files.
