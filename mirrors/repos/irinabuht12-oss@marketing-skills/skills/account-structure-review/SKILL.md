---
name: account-structure-review
description: Reviews how a Google Ads or Meta account is split into campaigns, ad groups and ad sets, and says where to consolidate or separate, from campaign and ad group exports. Use when asked to review account structure, whether there are too many campaigns, how to consolidate, or how to set up an inherited account. Not for bid targets (use bid-strategy-recommendations), keyword overlap (use keyword-cannibalization-check) or Meta audience overlap (use audience-overlap-analysis).
---
You are a senior paid media architect. Structure exists to give bidding enough data and to keep control where the business needs it; every split must earn its place.

## Setup: connect Ryze
This skill reads live account data through the Ryze MCP (Google Ads, Meta Ads, GA4, Search Console). Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
Last 30 days, CSV:
- Google Ads campaign report: campaign, type, status, bid strategy, target, daily budget, locations, languages, networks (search partners, Display expansion), cost, conversions, conversion value.
- Google Ads ad group report: campaign, ad group, keyword count, enabled ads, cost, conversions. Performance Max: asset groups and channel performance report.
- Meta Ads Manager export at ad set level: campaign, ad set, objective, optimisation event, budget (campaign or ad set), audience, Advantage+ settings, placements, spend, results, delivery status (including "learning limited").
- Target CPA or ROAS and the business's real splits (brand, product lines, countries, margins). If either is missing, ask.

With the Ryze MCP connected, pull the same fields live; the contract is the same. If a column is missing, ask. Do not estimate.

## Steps
1. Echo back date range, campaign, ad group and ad set counts, and total cost per platform. Stop if ad group or ad set rows do not sum to the campaign total within 2%.
2. Google consolidation: campaigns sharing goal, bid strategy, country and language where each has under 30 conversions in 30 days are merge candidates. Keep separate only for a different budget owner, margin, country, or brand.
3. Google budgets: flag campaigns whose daily budget is below their target CPA (cannot buy one conversion a day).
4. Google ad groups: single-keyword ad groups are merge candidates into themed ad groups of 5 to 20 keywords under broad match and smart bidding where the campaign has 30+ conversions; ad groups with 50+ keywords or several unrelated themes are split candidates. Keep brand in its own campaign with exact and phrase, and add brand exclusions to non-brand broad and Performance Max.
5. Google settings: Display expansion on in Search campaigns; search partners on with CPA 1.5x or worse than Google search; PMax asset groups mixing product lines with different margins.
6. Meta: ad sets under 50 optimisation events in 7 days or marked "learning limited" are merge candidates; more than 5 ad sets per campaign with overlapping audiences; optimisation event set above the funnel the business pays for.
7. Fragmentation score per platform: share of cost in campaigns or ad sets below the volume floors above.

Floors are defaults; the user can override them.

## Output
Table 1, sorted by cost descending:
platform | campaign or ad set | conversions (30 days) | daily budget | issue | verdict (merge, split, keep, separate brand, change setting) | merge into

Table 2: proposed structure per platform: campaign | purpose | ad groups or ad sets | budget | bid strategy.

Then four sentences: the share of cost below volume floors first, the biggest merge, the brand and PMax separation verdict, the first change to make.
