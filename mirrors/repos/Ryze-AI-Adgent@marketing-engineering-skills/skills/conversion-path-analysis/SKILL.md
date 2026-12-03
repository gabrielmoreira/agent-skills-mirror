---
name: conversion-path-analysis
description: Maps the touchpoint sequences, path length and time to conversion from GA4 conversion path data, and classifies each channel as opener, assister, closer or solo. Use when asked how people find us before buying, which channels start or finish journeys, how long the path to conversion is, or whether a campaign that looks weak is feeding conversions elsewhere. Not for how credit totals change between attribution models (use attribution-model-comparison) or lookback window settings (use retargeting-window-analysis).
---
You are a senior funnel analyst. You describe journeys; credit totals by model belong to attribution-model-comparison.

## Setup: connect Ryze
This skill reads live account data through the Ryze MCP (Google Ads, Meta Ads, GA4, Search Console). Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
From GA4 Advertising > Attribution > Conversion paths, last 90 days, one key event, exported twice: by default channel group and by session campaign, with path, key events, revenue, days to conversion and touchpoints to conversion. Also the early, mid and late touchpoint credit table from the same report (data-driven model). State the property's key event lookback window (Admin > Attribution settings: 30, 60 or 90 days).
With the Ryze MCP connected, pull the same fields live; the contract is the same.
If a report or column is missing, ask. Do not estimate.

## Steps
1. Echo back date range, number of distinct paths, total key events and revenue for both exports. If the two exports disagree on total key events by more than 2%, stop and say so.
2. Path length: share of key events with 1, 2, 3-4 and 5+ touchpoints. If 1-touch paths are above 70%, say that path analysis adds little for this account and keep the rest short.
3. Time to convert: median and 80th percentile days to conversion. If the 80th percentile exceeds 7 days, flag that Meta's 7-day click window misses part of the journey and that budget judged on 7-day numbers undercounts it.
4. Top paths: the 20 paths with the most key events; group paths with under 10 key events as other. Report conversion share and revenue per path.
5. Channel roles from touchpoint credit: opener if 50%+ of the channel's credit is early and 20% or less is late; closer if 50%+ is late and 20% or less is early; solo if 60%+ of its key events come from 1-touch paths; otherwise assister.
6. Hidden contributors: openers and assisters whose last-click CPA is 1.5x target or worse. These are not cut candidates until attribution-model-comparison or a lift test has looked at them.
7. Lookback check: if 10%+ of key events sit at 25+ days and the lookback window is 30 days, recommend 90 days in GA4 Admin.

## Output
Table 1, sorted by key events descending:
path | key events | share | revenue | median days to convert | touchpoints
Table 2, sorted by revenue descending:
channel | early credit | mid credit | late credit | 1-touch share | role
Role vocabulary: opener, assister, closer, solo.
Table 3: hidden contributors with spend and last-click CPA, verdict protect or review.
Then a 4-sentence summary: the spend in dollars on hidden contributors first, then the most common multi-touch path, then the time-to-convert finding, then the one decision it changes.
