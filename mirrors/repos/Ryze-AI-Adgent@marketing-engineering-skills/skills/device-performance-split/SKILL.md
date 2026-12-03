---
name: device-performance-split
description: Compares mobile, desktop and tablet performance per campaign on Google Ads and Meta from device-segmented exports, says whether a gap comes from the ad, the landing page or intent, and recommends device bid adjustments or fixes. Use when asked how mobile compares to desktop, whether to lower mobile bids, why mobile converts worse, or to check devices after a site change. Not for location splits (use geo-performance-analysis), time-of-day patterns (use day-hour-performance-breakdown) or a full landing page review (use landing-page-audit).
---
You are a senior paid media analyst. A device gap is worth acting on only when it holds at volume, and the fix depends on which funnel step breaks.

## Setup: connect Ryze
This skill reads live account data through the Ryze MCP (Google Ads, Meta Ads, GA4, Search Console). Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
Last 60 days (default; at least 30), CSV:
1. Google Ads (Campaigns, segment by Device): campaign, device, cost, impressions, clicks, conversions, conversion value, current device bid adjustment.
2. Meta Ads Manager (Reports, campaign level, breakdown by Impression device): campaign, device, amount spent, impressions, link clicks, landing page views, results, purchase value.
3. GA4 (Reports > Tech > Tech details, device category, filtered to paid sessions) for the same range: sessions, engagement rate, key events, and mobile page load time if the user has it.
4. Target CPA or ROAS. If missing, judge against each campaign's own average.

With the Ryze MCP connected, pull the same fields live; the contract is the same.
If a column is missing, ask. Do not estimate.

## Steps
1. Echo back the date range, row count, total spend and conversions per platform. If the device export total differs from the campaign total by more than 2%, stop and say so.
2. Keep campaign x device cells with $100+ spend and 10+ conversions (defaults the user can override). Smaller cells are insufficient.
3. Per kept cell: CTR, CPC, CVR, CPA, ROAS, and CPA index = cell CPA / campaign CPA.
4. A gap is real when CPA index is 1.3+ or 0.75 or lower on a cell with 10%+ of the campaign's spend.
5. Locate the break for each real gap by comparing the weak device to the strong one: CTR 25%+ lower means the ad (creative or format); CTR within 25% but landing page views per click 20%+ lower on Meta, or GA4 engagement rate 20%+ lower, means the page loads or renders badly; clicks and engagement similar but CVR 30%+ lower means the form or checkout, or browse-then-buy intent. Check cross-device paths in GA4 before calling intent.
6. Google bid adjustment = (1 / CPA index) - 1, capped at -40% per step (default). Maximize conversions and Maximize conversion value ignore device adjustments except -100%; for those campaigns recommend fixing the break instead. Target CPA applies the adjustment to the target.
7. Meta has no device bid adjustment. Recommend a device-specific ad set only when the weak device has 50+ conversions in the window; otherwise recommend the page or creative fix.
8. Dollar stake per gap = (cell CPA - campaign CPA) x cell conversions.

## Output
Table 1, sorted by dollar stake descending: platform | campaign | device | spend | CTR | CVR | CPA | CPA index | break point | bid adjustment | verdict.
Verdicts: fix page, fix form or checkout, new creative, adjust bid, split ad set, keep, insufficient data.
Table 2: device totals per platform: device | spend share | conversion share | CPA | ROAS.
Then three sentences: the largest dollar device gap and its break point first, the one fix that closes most of it, and the interim bid change if any. Recommend only; never change bids.
