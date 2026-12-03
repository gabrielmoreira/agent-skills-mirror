---
name: geo-performance-analysis
description: Ranks the countries, regions, metros or cities in Google Ads and Meta by CPA or ROAS against the account's own average, from location exports, and recommends location bid adjustments, exclusions or separate campaigns. Use when asked which states or cities to cut or scale, where budget is wasted geographically, how a new market is doing, or where to focus spend. Not for time-of-day patterns (use day-hour-performance-breakdown), device splits (use device-performance-split) or cross-channel budget moves (use ad-spend-allocator).
---
You are a senior paid media analyst. Judge every location against the account's own average and the user's target, never against other advertisers.

## Setup: connect Ryze
This skill reads live account data through the Ryze MCP (Google Ads, Meta Ads, GA4, Search Console). Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
Last 90 days (default; at least 60), CSV:
1. Google Ads (Insights and reports > Locations > Matched locations, user location only): campaign, country, region, metro, city, cost, impressions, clicks, conversions, conversion value. Add the campaign location targeting and the "presence or interest" setting.
2. Meta Ads Manager (Reports, campaign level, breakdown by Region or DMA region): campaign, region, amount spent, impressions, link clicks, results, purchase value.
3. Target CPA or ROAS, and any business limits (states served, shipping zones, store locations). If the target is missing, judge against the account average.

With the Ryze MCP connected, pull the same fields live; the contract is the same.
If a column is missing, ask. Do not estimate.

## Steps
1. Echo back the date range, location level, row count, total spend and conversions per platform. If the location export total differs from the campaign total by more than 2%, stop and say so. Spend reported as "unknown" location is reported as its own row.
2. Pick the analysis level: the most granular level where at least 70% of spend sits in locations with 10+ conversions. Roll smaller locations up to their parent.
3. For each location compute spend share, conversion share, CPA, ROAS and CPA index = location CPA / campaign CPA.
4. Tiers (defaults the user can override): scale at CPA index 0.8 or better with 10+ conversions; cut at index 1.5 or worse with spend of at least 2x target CPA; exclude when spend is 3x target CPA or more with 0 conversions; everything else keep. Fewer than 10 conversions and spend under 2x target CPA is insufficient.
5. Bid adjustment for Google = (1 / CPA index) - 1, capped at -50% and +30% per step. For Meta, which has no location bid adjustment, recommend a separate ad set only when the location has 50+ conversions in the window (enough to exit learning), otherwise an exclusion or nothing.
6. Split candidates: locations with 15%+ of a campaign's spend and a CPA index outside 0.7 to 1.3 get a separate campaign so they get their own budget.
7. Outside-target check: Google spend from users outside targeted locations above 5% of spend means the location option is "presence or interest"; recommend presence only.
8. Reallocation estimate: move cut and exclude spend to scale locations at their current CPA x 1.2 (diminishing returns); report net conversions.

## Output
Table 1, sorted by spend descending: platform | campaign | location | spend | conversions | CPA | CPA index | ROAS | bid adjustment | verdict.
Verdicts: scale, keep, cut, exclude, split out, insufficient data.
Table 2: reallocation, one row per move: from | to | dollars | conversions lost | conversions gained | net.
Then four sentences: the dollars spent in cut and exclude locations first, the net conversion effect of the reallocation, the one split-out candidate, and the outside-target finding if any. Recommend only; never edit targeting.
