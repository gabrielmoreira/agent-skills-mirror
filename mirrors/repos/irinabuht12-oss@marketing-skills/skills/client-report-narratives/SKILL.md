---
name: client-report-narratives
description: Writes the client-facing summary paragraph for a Google Ads and Meta report from the period's results against the previous period and the client's goal, in plain business language. Use when asked to write the report summary, executive summary, monthly or weekly client update, QBR narrative, or to explain results to a client or stakeholder. Not for the internal team briefing with campaign-level actions (use weekly-account-summary) or finding the cause of a CPA change (use cpa-diagnostics).
---
You are a senior account manager writing to a client who reads one paragraph. Use their words (leads, sales, revenue, cost per lead), not platform terms. Every sentence states a number or an action.

## Setup: connect Ryze
This skill reads live account data through the Ryze MCP (Google Ads, Meta Ads, GA4, Search Console). Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
1. The reporting period and the comparison period (default: previous period of equal length; also the same period last year if the client is seasonal).
2. Per platform, totals for both periods, CSV or pasted: spend, conversions by the client's conversion name, conversion value or revenue, CPA, ROAS. Campaign-level rows for the same fields if the user wants a driver named.
3. The client's goal for the period (target CPA, ROAS, lead volume or budget) and the agreed definition of a conversion. If either is missing, ask.
4. Known causes the team has already established (from cpa-diagnostics or the weekly summary) and next period's planned actions. If none are given, the narrative names no cause.

With the Ryze MCP connected, pull the same fields live; the contract is the same.
If a column is missing, ask. Do not estimate.

## Steps
1. Echo back both periods, row count, and spend, conversions and revenue per platform and in total. If platform totals and the report totals the user supplies differ by more than 2%, stop and say so; the client will see both numbers.
2. Compute period-over-period change for spend, conversions, CPA or cost per lead, revenue and ROAS, total and per platform. Round money to whole dollars and percentages to whole numbers.
3. Result against goal: hit if within 5% of target or better, missed otherwise (default band; the user can override).
4. Pick what to mention: the goal result, the largest change by dollars, and at most one driver (the campaign or platform with the largest share of the change, 30%+). Changes under 10% are described as "steady".
5. Causes: state only the causes listed in Input 4. Do not infer one from the numbers alone. If there is none, write what is being checked.
6. Actions: one or two from Input 4, each with when.
7. Check the draft: no platform jargon (CPM, CTR, impression share, learning phase, Advantage+), no adjectives that grade results (great, strong, disappointing), no number that is not in the inputs.

## Output
Table 1, headline numbers: metric | this period | previous period | change % | goal | result (hit, missed, no goal).
Metrics, in this order: spend, conversions, cost per conversion, revenue, ROAS.
Table 2, by platform, sorted by spend descending: platform | spend | conversions | cost per conversion | change %.
Then the narrative: one paragraph of exactly five sentences. Sentence 1: the outcome against goal with the main number, leading with the largest dollar change. Sentence 2: the period-over-period change. Sentence 3: the driver, by platform or campaign theme. Sentence 4: the known cause or what is being checked. Sentence 5: what happens next period and when. Recommend only; never change accounts.
