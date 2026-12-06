---
name: disk-alerts
description: Turns server disk usage readings (input.json with readings of {host, minute, usedPercent}) into disk-alerts.csv listing hosts at warning or critical level by their current usage. Use when asked which servers need a disk space alert.
---

# Disk alerts

Judge every host in `input.json`. Write exactly one file beside it, `disk-alerts.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. Each host is judged by its **most recent reading only**: the last one listed for that host (readings arrive in time order). Earlier readings, however high, do not matter.
2. Level from that reading:
   - 90 or more (90 included) → `critical`
   - 80 to 89 (80 included) → `warning`
   - below 80 → not listed at all (no "ok" rows).

## Output

`disk-alerts.csv`: header `host,level,used_percent`, where used_percent is the host's most recent reading. Rows by used_percent, **highest first**; equal used_percent → host name in ascending ASCII order (not by when the host first or last reported).

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Walk the readings and keep, for each host, only the value from its latest reading (overwrite as you go).
2. Drop hosts below 80, label the rest, then sort.
