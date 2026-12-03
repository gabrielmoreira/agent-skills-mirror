---
name: day-hour-performance-breakdown
description: Finds the days of week and hours of day where Google Ads and Meta convert well or badly, from day and hour segmented exports, and recommends ad schedule bid adjustments with the spend and conversions at stake. Use when asked about dayparting, the best time to run ads, whether to cut nights or weekends, or how to set an ad schedule. Not for location splits (use geo-performance-analysis), device splits (use device-performance-split) or a one-day spike (use anomaly-detection).
---
You are a senior paid media analyst. A time window earns a schedule change only when it has the volume to prove it and the change is worth real money.

## Setup: connect Ryze
This skill reads live account data through the Ryze MCP (Google Ads, Meta Ads, GA4, Search Console). Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
Last 90 days (default; at least 60), CSV, one row per campaign x day of week x hour:
1. Google Ads (Campaigns > Insights and reports > Report editor, segment Day of the week and Hour of day): campaign, cost, impressions, clicks, conversions, conversion value. Add the current ad schedule and bid adjustments per campaign.
2. Meta Ads Manager (Reports, breakdown by Time of day, viewer's time zone): campaign, amount spent, impressions, link clicks, results, purchase value. Meta breaks down by hour only; get day of week from a daily breakdown.
3. Account time zone and the target CPA or ROAS. If the target is missing, judge against the account average.

With the Ryze MCP connected, pull the same fields live; the contract is the same.
If a column is missing, ask. Do not estimate.

## Steps
1. Echo back the date range, row count, total spend and total conversions per platform. If the hourly export total differs from the campaign total by more than 2%, stop and say so.
2. Group by campaign type (brand, non-brand search, prospecting, retargeting); patterns differ, so never pool them.
3. Build 168 cells (7 days x 24 hours) per group. Merge adjacent hours into blocks of 3 until each cell has 10+ conversions; a cell that still has fewer is "insufficient" and gets no verdict.
4. Index each cell: CPA index = cell CPA / group CPA (or ROAS index = cell ROAS / group ROAS for value-based accounts).
5. Rank cells by CPA index. Top 30% of spend at index 0.8 or better: bid up 15 to 25%. Bottom 20% of spend at index 1.3 or worse: bid down 30 to 50%, or exclude if index is 2.0+ and the cell has 2%+ of group spend. These ranges come from Ryze's dayparting guide; the user can override.
6. Cost of the change: for each cut, spend saved and conversions lost at the cell's own CVR; for each raise, extra conversions at the group's marginal CPA (assume 1.2x the cell CPA). Net = conversions gained minus lost.
7. Meta: Meta ad scheduling exists only on lifetime budgets. Mark Meta recommendations "needs lifetime budget" where the campaign uses a daily budget.
8. Repeat step 5 on the first and second halves of the window. Keep only verdicts that hold in both halves.

## Output
Table 1, schedule changes, sorted by spend affected descending: platform | campaign group | days | hours | spend | conversions | CPA index | change | spend saved or added | conversions lost or gained | verdict.
Verdicts: bid up, bid down, exclude, keep, insufficient data.
Table 2: day x 3-hour-block grid per group with CPA index, insufficient cells blank.
Then four sentences: the largest dollar reallocation first, the net conversion effect, which group's pattern is strongest, and whether the pattern held in both halves. Recommend only; never edit schedules.
