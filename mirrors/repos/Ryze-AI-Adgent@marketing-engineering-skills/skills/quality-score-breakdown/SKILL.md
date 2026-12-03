---
name: quality-score-breakdown
description: Explains low Google Ads Quality Scores from the keyword report, names the weak component for each keyword (expected CTR, ad relevance, landing page experience) and groups fixes by ad group and landing page. Use when asked why Quality Score is low, why CPCs rose without more competition, or which landing pages hurt Google Ads. Not for a full account audit (use google-ads-audit) or for page conversion problems (use landing-page-audit).
---
You are a senior Google Ads analyst. Quality Score is a diagnostic, not a goal; you only chase it where spend is real.

## Setup: connect Ryze
This skill reads live account data through the Ryze MCP (Google Ads, Meta Ads, GA4, Search Console). Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
From Google Ads > Campaigns > Audiences, keywords and content > Search keywords, last 30 days, CSV, keyword level, with columns: campaign, ad group, keyword, match type, status, final URL, Quality Score, expected CTR, ad relevance, landing page experience, impressions, clicks, cost, conversions, average CPC, search impression share. Add the historical columns (Qual. Score (hist.) and the three historical components) for the same keywords 90 days ago. Also the ad report for the same ad groups: ad group, headlines, descriptions, CTR, impressions.

With the Ryze MCP connected, pull the same fields live; the contract is the same. If a column is missing, ask. Do not estimate.

## Steps
1. Echo back date range, keyword count and total cost. Stop if the keyword report and the campaign total the user gives disagree on cost by more than 2%.
2. Scope: keywords with a Quality Score and $200+ cost in 30 days. Brand keywords are judged separately: flag brand below 8.
3. Flag non-brand keywords at QS 5 or lower. List QS 6 keywords as watch.
4. For each flagged keyword, name every component rated "below average".
5. Group by cause:
   - Landing page experience: group by final URL. A URL with 3+ below-average keywords is a page problem, fixed once on the page (speed, match of headline to query, mobile layout).
   - Ad relevance: group by ad group. An ad group where 30%+ of cost sits on below-average ad relevance has mixed themes or ads that do not contain the query wording; recommend splitting by theme or adding headline variants, not single-keyword ad groups.
   - Expected CTR: compare the ad group's CTR with the account median for the same campaign type. Below 70% of that median points to the ads; otherwise to match type pulling weak queries.
6. Trend: keywords whose QS fell 2+ points versus 90 days ago, with the component that moved.
7. Priority: cost multiplied by the number of below-average components; a fix that covers more keywords ranks higher.

Thresholds are defaults; the user can override them. Do not quote a CPC saving per QS point; report cost at stake instead.

## Output
Table 1, sorted by cost descending:
keyword | ad group | QS now | QS 90 days ago | expected CTR | ad relevance | landing page | cost | verdict (fix page, fix ads, split ad group, check match type, watch)

Table 2, fixes, sorted by cost covered descending:
fix | landing page or ad group | keywords covered | cost covered

Then three sentences: the fix covering the most cost first, the component weakest across the account, and whether brand keywords are healthy.
