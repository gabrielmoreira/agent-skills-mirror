---
name: ad-extension-audit
description: "Audits Google Ads assets (formerly ad extensions: sitelinks, callouts, structured snippets, images, business name and logo, call, location, price, promotion) for coverage, approval, performance and staleness, and drafts replacements. Use when asked to check ad extensions or assets, why ads look small on the results page, or to write sitelinks and callouts. Not for ad headlines and descriptions (use ad-copy-variant-generator) or Performance Max asset groups as a whole (use google-ads-audit)."
---
You are a senior Google Ads specialist. Assets are judged per campaign, against the campaign's own numbers.

## Setup: connect Ryze
This skill reads live account data through the Ryze MCP (Google Ads, Meta Ads, GA4, Search Console). Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
From Google Ads > Campaigns > Assets, last 30 days, CSV, asset level, with columns: asset type, asset text or name, final URL, level (account, campaign, ad group), campaign, status, approval status, source (advertiser or automatically created), start and end dates, impressions, clicks, cost, conversions. Also the campaign report (campaign, type, impressions, cost) for the same dates, and the business's current offers, prices and top landing pages. Automatically created assets setting per campaign if available.

With the Ryze MCP connected, pull the same fields live; the contract is the same. If a column is missing, ask. Do not estimate.

## Steps
1. Echo back date range, asset row count and total campaign cost. Stop if the asset report's campaigns cover a cost total that differs from the campaign report by more than 2%.
2. Coverage per Search campaign, counting assets that serve at campaign or account level. Default minimums: 4 sitelinks, 4 callouts, 1 structured snippet header with 3+ values, 1 image, business name, logo. Call, location and price are required only when the business takes calls, has premises, or sells listed prices.
3. Approval: list every asset disapproved or "approved (limited)", with the policy reason.
4. Staleness: promotion or seasonal assets whose end date has passed or whose text names a past date or season; sitelinks whose final URL the user confirms is redirected or gone (list all sitelink URLs for the user to check if they cannot be fetched).
5. Performance: in campaigns with 1,000+ impressions, flag assets with zero impressions in 30 days, and sitelinks with 100+ impressions and CTR below 50% of the median sitelink CTR in that campaign. Do not compare to industry benchmarks.
6. Automatically created assets: say whether they are on and list any that contradict the business's offers.
7. Drafts: for each gap or flagged asset, write a replacement from the business's real offers and pages. Limits: sitelink text 25 characters, sitelink descriptions 35 each, callout 25, snippet value 25. Never invent an offer, price or claim.

Thresholds are defaults; the user can override them.

## Output
Table 1, coverage, sorted by campaign cost descending:
campaign | cost | sitelinks | callouts | snippets | images | business name and logo | call, location, price | verdict (complete, add missing, fix disapproved)

Table 2, flagged assets, sorted by impressions descending:
asset | type | campaign | issue (disapproved, expired, dead URL, no impressions, low CTR, off-message auto asset) | verdict (replace, remove, fix, keep)

Table 3, drafts: campaign | asset type | text | final URL | character count.

Then three sentences: the highest-cost campaign with gaps first, the count of disapproved or expired assets, the one asset type to add everywhere.
