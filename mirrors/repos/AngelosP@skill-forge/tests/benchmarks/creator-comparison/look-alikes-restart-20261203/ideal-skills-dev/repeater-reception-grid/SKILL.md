---
name: repeater-reception-grid
description: Report common beacon bursts per receiver pair from input.json in burst-overlap.csv. Use for a repeater overlap grid, not for signal strength peaks.
---

# Receiver overlap grid

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

Read `input.json`. For each receiver on the roster, collect the different `burst` IDs from its captures. Repeated captures of the same ID at one receiver count once, including if their levels differ. Ignore the value of `level` entirely. A receiver with no captures has no burst IDs.

Sort the receiver names in ascending ASCII order. Pair each receiver with every name that follows it, so each unordered pair appears only once and a receiver is never paired with itself. For each pair, count how many distinct IDs both receivers have. Include the pair even when that count is zero or one receiver has no captures.

Write only `burst-overlap.csv` next to the unchanged input. Use header `receiver_a,receiver_b,shared`, with the earlier receiver written as `receiver_a`. Sort rows by `receiver_a` then `receiver_b`, both ascending ASCII, regardless of the count.
