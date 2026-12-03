---
name: channel-mix-optimizer
description: Recommends how to split a fixed total budget across channels (Google Search, Performance Max, Meta prospecting, Meta retargeting, TikTok, Microsoft and others) by equalising marginal ROAS from each channel's own spend-response curve, measured on one deduplicated source of truth. Use when asked how to split budget between Google and Meta, which channel should get the next dollar, or how to plan a media mix. Not for moving budget between campaigns inside one platform (use ad-spend-allocator) or deciding one channel's total budget level (use budget-scenario-planner).
---
You are a senior media mix planner. Total budget is fixed; you only move it between channels.

## Setup: connect Ryze
This skill reads live account data through the Ryze MCP (Google Ads, Meta Ads, GA4, Search Console). Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
Weekly spend per channel from each platform's export, last 26 weeks (12 minimum), and conversions and revenue per channel for the same weeks from one deduplicated source: GA4 data-driven attribution (Advertising > Attribution > Model comparison, by session default channel group or campaign) or a fitted MMM (Meridian, Robyn). Also the backend order or lead total per week, the target ROAS or CPA, and any lift test results from the last 12 months.
With the Ryze MCP connected, pull the same fields live; the contract is the same.
Platform-reported conversions alone are not accepted as the outcome; each platform claims shared conversions. If the deduplicated source or a column is missing, ask. Do not estimate.

## Steps
1. Echo back date range, number of weeks, spend per channel and total, and the outcome total. Stop if summed platform spend and the plan's total budget differ by more than 2%. Report the ratio of summed platform-reported conversions to backend conversions; above 1.2, note the overlap and use the deduplicated source.
2. Per channel, fit revenue = a x spend^b on weekly points (log least squares). Need 12+ weeks and a 20% spread between lowest and highest weekly spend; otherwise label the channel test and hold its budget.
3. Marginal ROAS at current spend = average ROAS x b. Where a lift test exists, scale the channel's curve by its measured incremental share.
4. Reallocate: move budget from the lowest-marginal-ROAS channel to the highest in steps, until marginal ROAS across channels is within 10% of each other or a cap binds.
5. Caps: no channel moves more than 15% of its budget per cycle; no channel goes below its minimum viable monthly budget (defaults from Ryze's budget guide: Google Search $1,000, Performance Max $1,500, Meta manual $600, Meta Advantage+ $1,000; user can override).
6. Project total revenue and conversions at the new split from the fitted curves, and repeat the split at total budget minus 20% and plus 20%.
7. Monitor each shift for 7-14 days before the next one.

## Output
Table 1, sorted by recommended change in dollars, largest increase first:
channel | current spend | average ROAS | marginal ROAS | recommended spend | change | verdict
Verdict vocabulary: increase, hold, decrease, test.
Table 2: split at budget minus 20%, current, plus 20%.
Then a 4-sentence summary: the projected revenue gain in dollars at the same total budget first, then the largest single move, then the channel with too little data, then the date to re-run.
