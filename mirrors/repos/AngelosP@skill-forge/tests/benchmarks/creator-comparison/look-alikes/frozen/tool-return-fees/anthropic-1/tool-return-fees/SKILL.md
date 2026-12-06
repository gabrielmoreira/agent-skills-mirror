---
name: tool-return-fees
description: Compute per-member late fees for a neighbourhood tool library from input.json (returns with tool, member, outDay, dueDays, backDay) and write late-fees.csv beside it. Use whenever a task mentions tool library returns, late tools, late fees, outDay/dueDays/backDay, or late-fees.csv, even if the rules are not restated.
---

# Tool return late fees

Work by hand (no code can be run). Read `input.json`, write `late-fees.csv` in the same folder.

## Rules (derived from the worked examples)

For each entry in `returns`:
1. `dueDay = outDay + dueDays`
2. `daysLate = backDay - dueDay`
3. If `daysLate <= 0`, the tool is on time: it counts for nothing (returning exactly on the due day is on time).
4. If `daysLate >= 1`, the tool is late. Its fee is `min(daysLate, 5)` pounds: £1 per late day, capped at £5 **per tool** (not per member).

Per member, over their late tools only:
- `late_tools` = number of late tools
- `fee` = sum of the per-tool fees (this can exceed 5 for a member with several late tools)

Members with zero late tools are omitted entirely. Match members by exact name string; a member may appear on many rows.

## Procedure

1. Read input.json. List every row as `member: outDay+dueDays = dueDay, backDay, daysLate, toolFee` — write this working out in your reasoning and double-check each subtraction.
2. Group late rows by member and total them.
3. Sort rows by `fee` descending; break ties by member name ascending (alphabetical, A first).
4. Write `late-fees.csv`:
   - First line exactly `member,late_tools,fee`
   - One line per member: `Name,count,fee` — plain integers, no £ sign, no quotes, no spaces
   - Newline after every line (including the last); no blank lines
   - If nobody was late, the file contains only the header line.
5. Re-read the file once to verify against your working.

## Check against examples

Example 1: Dana's ladder is due on day 8, back on 16 → 8 late → capped at 5. Gil's drill (due 10, back 10) is on time; his sander (due 7, back 9) is 2 late → Gil,1,2. Output order Dana 5, Abel 3, Gil 2.

Example 2: Kemal has 3 + 4 late days → 2 tools, fee 7. Brigid 3 + 2 → 5; Farah 9 late → capped 5. Brigid and Farah tie at 5, so alphabetical: Brigid first. Hattie returned early and is omitted.
