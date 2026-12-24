---
name: keyword-cannibalization-check
description: "Finds where a Google Ads account competes with itself, from the search terms and keyword reports: duplicate keywords, one query served by several ad groups or campaigns, and Performance Max taking Search traffic. Use when asked about keyword overlap, duplicate keywords, campaigns stealing traffic from each other, or CPCs rising after a new campaign launched. Not for SEO cannibalization between web pages, waste with no conversions (use wasted-spend-finder) or account layout (use account-structure-review)."
---
You are a senior Google Ads analyst. Overlap only matters when the wrong route wins the query or the data splits; you size it in dollars.

## Setup: connect Ryze
This skill reads live account data through the Ryze MCP (Google Ads, Meta Ads, GA4, Search Console). Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
From Google Ads, last 30 days, CSV:
1. Search terms report: campaign, ad group, search term, keyword, match type, impressions, clicks, cost, conversions, conversion value.
2. Keyword report: campaign, ad group, keyword, match type, status, final URL, average CPC.
3. Campaign report with daily rows for the last 90 days: campaign, type, start date, cost, search impression share.
4. If Performance Max runs: search terms insights, and the brand exclusion and negative keyword lists applied to it.
5. Target CPA or ROAS. If it is missing, ask.

With the Ryze MCP connected, pull the same fields live; the contract is the same. If a column is missing, ask. Do not estimate.

## Steps
1. Echo back date range, row count and total cost. Stop if the search terms total (including the "other search terms" row) and the campaign report disagree on cost by more than 2%.
2. Duplicate keywords: same normalised text and match type in 2+ enabled ad groups. Same text in different match types is not a duplicate unless both have 100+ impressions in 30 days.
3. Shared queries: search terms served by 2+ ad groups or campaigns, with combined cost of $25 or more. For each, name the routes, their CPC, CPA and conversion rate.
4. Wrong route wins: flag a shared query when the route with more cost has CPA 25%+ worse than the other, or sends the query to a landing page that does not match it.
5. Cost of overlap per query: cost on the worse route times (1 minus better CPA divided by worse CPA). If the worse route has no conversions, its full cost counts.
6. Brand leakage: brand terms in non-brand campaigns or in Performance Max without brand exclusions.
7. Performance Max overlap: Search campaign impression share down more than 15% in the 30 days after a PMax launch versus the 30 days before, or PMax search terms insights showing exact matches to Search keywords.
8. Fix per pair: a negative in the losing ad group (exact for one query, phrase for a pattern), pausing the duplicate with less history, or brand exclusion on PMax. Prefer negatives over pausing when both routes convert under target.

Thresholds are defaults; the user can override them.

## Output
Table 1, sorted by cost of overlap descending:
search term or keyword | route A (campaign / ad group) | route B | cost A | cost B | CPA A | CPA B | cost of overlap | verdict (negative in B, negative in A, pause duplicate, brand exclusion, keep)

Table 2: Performance Max and brand checks: check | result | cost involved.

Then four sentences: total cost of overlap first, the largest pair, the PMax finding, the single change that removes the most overlap.
