---
name: tool-return-fees
description: Works out tool library late fees per member from tool returns (input.json with returns of {tool, member, outDay, dueDays, backDay}) and writes late-fees.csv. Use when asked what members owe a tool library for tools brought back late.
---

# Tool library late fees

Work out late fees from `input.json`. Write exactly one file beside it, `late-fees.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Due day** = `outDay + dueDays`. A tool back on or before the due day is on time.
2. **Late days** = `backDay − due day` when positive; otherwise the tool is not late.
3. **Fee per late tool** = 1 per late day, **at most 5 per tool** (9 late days → 5).
4. **Member fee** = the fees of all their late tools added together, with **no** overall limit (3 + 4 = 7).
5. **late_tools** = how many of the member's tools were late.
6. Members with no late tool are **left out**.
7. **Order:** largest fee first. Equal fees in ascending ASCII order of member name (not first-seen order, not by number of tools or late days).

## Output

`late-fees.csv`: header `member,late_tools,fee`, one row per member with something late.

## Worked example

Kemal: strimmer out 20 for 3 days, back 26 → 3 late; socket set out 19 for 7, back 30 → 4 late → fee 7. Farah: out 18 for 3, back 30 → 9 late → 5. Brigid: two tools 3 and 2 late → 5. Rows: Kemal,2,7 then Brigid,2,5 then Farah,1,5. Hattie (drill due 28, back 26) is left out.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. For each return, write the due day, late days and capped fee.
2. Add up per member, counting late tools.
3. Order by fee, ties by name, and write the file.
