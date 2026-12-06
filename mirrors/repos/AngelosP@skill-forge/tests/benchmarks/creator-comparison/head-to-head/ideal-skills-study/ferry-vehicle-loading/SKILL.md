---
name: ferry-vehicle-loading
description: Plans which booked vehicles board a ferry's vehicle deck (input.json with deckMetres and vehicles of reg, metres, checkedIn, priority) and writes loading-plan.json. Use when asked which vehicles make the next ferry sailing and which stay behind.
---

# Ferry vehicle loading

Read `input.json` and write exactly one file beside it, `loading-plan.json`. Do not change `input.json` and do not leave any other files behind.

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

## Rules

1. **Loading sequence:** all vehicles with `priority` true come before all others. Within each group, take vehicles by `checkedIn`, earliest first. The listing order in `input.json` does not matter.
2. Start with space = `deckMetres`. Go through the sequence once:
   - if the vehicle's `metres` is **less than or equal to** the space left, it boards and the space goes down by its length (a vehicle exactly as long as the space boards);
   - otherwise it stays behind, and you **carry on** with the next vehicle — later, shorter vehicles can still board.
3. `spareMetres` is the space left at the end.

## loading-plan.json

```json
{
  "boarded": ["<reg>", "..."],
  "leftBehind": ["<reg>", "..."],
  "spareMetres": 0
}
```

Both lists are in the loading sequence from rule 1. Write each list item on its own line with 2-space indentation; an empty list is `[]`.

## Steps

1. Write the sequence: priority vehicles by check-in time, then the rest by check-in time.
2. Walk it with a running space total, marking each vehicle boarded or left behind.
3. Write the file.
