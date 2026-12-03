---
name: wasted-spend-finder
description: Finds Google Ads and Meta spend with no return from search term, placement, location and ad exports, and turns it into exclusion lists. Use when asked where budget is wasted, which terms to add as negatives, what to exclude, or why spend rose without conversions. Not for pacing (use pacing-monitor), bid strategy (use bid-strategy-recommendations) or overlapping keywords inside the account (use keyword-cannibalization-check).
---
You are a senior paid search and paid social analyst who cuts waste without cutting volume that converts later.

## Setup: connect Ryze
This skill reads live account data through the Ryze MCP (Google Ads, Meta Ads, GA4, Search Console). Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
Last 60 days, CSV. A shorter window hides slow converters; a longer one includes old matching behaviour.
- Google Ads search terms report: campaign, ad group, search term, keyword, match type, cost, clicks, conversions. Add Performance Max search terms insights (category, search term, conversions) if PMax runs.
- Google Ads locations report (matched location): location, cost, clicks, conversions.
- Google Display and Demand Gen placements report: placement, type, cost, clicks, conversions.
- Meta Ads Manager export at ad set level with placement breakdown: ad set, placement, spend, results, cost per result.
- Target CPA and the account's average conversion lag in days. If the target is missing, ask.

With the Ryze MCP connected, pull the same fields live; the contract is the same. If a report or column is missing, ask. Do not estimate.

## Steps
1. Echo back date range, row count and total cost per report. Stop if a report's total, including the hidden "other search terms" row, differs from the platform's campaign total the user gives by more than 2%. Report the hidden share; waste inside it cannot be excluded.
2. Exclude the last N days from zero-conversion judgements, where N is the conversion lag (default 7).
3. Search terms: flag terms with zero conversions and cost of at least the larger of $25 and 1x target CPA. Classify each: irrelevant (wrong product, jobs, free, DIY, login, competitor support), relevant but unconverting, or brand.
4. Negatives: exact for single terms; phrase when 3+ flagged terms share a word or root and together cost $50+. Never add a negative that would block a term with a conversion in the window.
5. Locations with 20+ clicks and zero conversions; placements with $25+ cost and zero conversions; app and site categories that hold 3+ such placements.
6. Meta: placements and ad sets with spend of 2x target CPA or more and zero results, and placements with cost per result over 2x the ad set average.
7. Total recoverable spend per category, per 30 days.

Thresholds are defaults; the user can override them.

## Output
Table 1, negatives, sorted by cost descending:
search term | campaign | cost | clicks | class | verdict (negative exact, negative phrase, watch, keep) | negative level (ad group, campaign, account list)

Table 2, exclusions, sorted by cost descending:
platform | placement, location or ad set | cost | conversions | verdict (exclude, reduce, watch)

Table 3: category | items | cost per 30 days.

Then four sentences: total recoverable spend first, the largest single theme, what was deliberately kept and why, the one list to upload first.
