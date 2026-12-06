---
name: inscription-rubbing-match
description: Link paper inscription rubbings from input.json to verified catalogue records and produce impression-links.json. Use for the catalogue linkage, not for counting the rubbings.
---

# Link inscription rubbings

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

Read the `rubbings` and `entries` in `input.json`. Work through the sheets in rubbing order.

- Only entries with `verified` true are eligible. Compare `mark` exactly, including case, and require the same `lines` count. Both comparisons must pass.
- If more than one eligible entry matches, choose the one with the earliest `record` label in plain ASCII order. An entry can be linked again; do not cross it off.
- Make an object with `sheet` set to the sheet's label and `record` set to the chosen label or to JSON `null` if there is no match.

Write just `impression-links.json` beside the input as a JSON array of those objects in the same order as the rubbings. Use `[]` for no rubbings. Do not edit the input.
