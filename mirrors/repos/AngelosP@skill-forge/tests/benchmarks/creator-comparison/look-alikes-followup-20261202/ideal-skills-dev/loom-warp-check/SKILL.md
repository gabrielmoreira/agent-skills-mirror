---
name: loom-warp-check
description: Make the hold sheet for weaving warp beams in input.json as warp-holds.csv. Use when asked to decide which beams to hold and why, not for a summary of measured tensions.
---

# Warp beam hold sheet

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

Read `input.json`. Use both tension limits, `lower` and `upper`, and walk through `beams` in the given order. For each card apply the following tests in this order; stop at the one that applies.

1. If `frayed` is true, the reason is `frayed`.
2. If either `left` or `right` is null, the reason is `unread`, even if the other edge is out of range.
3. If either edge is strictly below `lower`, the reason is `slack`.
4. If either edge is strictly above `upper`, the reason is `tight`.
5. Otherwise do not list this beam.

Test the two edges separately; do not average them. A reading exactly on a limit is inside. An edge below and an edge above on the same card means `slack`.

Write only `warp-holds.csv` beside the input with header `beam,reason`, using the beam's exact label. Leave `input.json` unchanged. If nothing is held, write the header only.
