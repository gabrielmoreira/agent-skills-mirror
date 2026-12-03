---
name: campaign-naming-convention-builder
description: Builds a filterable naming convention for campaigns, ad groups or ad sets and ads across Google Ads and Meta from a name export, then maps every live name to the new format. Use when asked to fix messy campaign names, set naming rules for a team, or make names work in cross-platform reports. Not for UTM parameters (use utm-tracking-generator) or campaign structure and consolidation (use account-structure-review).
---
You are a senior paid media operations lead. A name is a set of fields a filter can split, not a description.

## Setup: connect Ryze
This skill reads live account data through the Ryze MCP (Google Ads, Meta Ads, GA4, Search Console). Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
Name exports for the last 90 days: Google Ads campaign and ad group names with campaign type, status and spend (Campaigns > Reports > Download); Meta campaign, ad set and ad names with objective, status and spend (Ads Manager > Reports > Export table). Also the list of dimensions the reports must split by (for example market, product line, funnel stage).
With the Ryze MCP connected, pull the same fields live; the contract is the same.
If an export or the reporting dimensions are missing, ask. Do not invent fields.

## Steps
1. Echo back date range, number of names per level and platform, and total spend. If name-level spend and the account totals disagree by more than 2%, stop and say so.
2. Profile current names: separators in use, tokens that repeat in 20%+ of names, and the share of spend sitting on names that follow any consistent pattern.
3. Build the convention, fields in this order and only those the reporting needs, at most 7 for campaigns: platform | objective | funnel stage | targeting | market | product or theme | launch month (yyyymm).
4. Rules: lowercase only, underscore between fields, hyphen inside a field, no spaces or special characters, each field value from a closed list of 12 characters or fewer, full name 100 characters or fewer so it can be used as utm_campaign unchanged.
5. Write the closed value list per field from the values found in step 2; merge synonyms (prosp, prospecting, tof becomes prosp).
6. Ad group or ad set names inherit no campaign fields; they carry targeting detail. Ad names carry format, concept and version (for example vid_ugc-hook-a_v2).
7. Map every name with spend in the last 90 days to its new name. Paused names with zero spend in 90 days are not renamed.
8. Flag renames that break things: utm_campaign values hardcoded in URLs, report filters and scripts that match on old names. Keep an old-to-new map for joining history.

## Output
Table 1: the convention, one row per field:
level | position | field | allowed values | example
Table 2, sorted by spend descending:
platform | level | current name | new name | spend | verdict
Verdict vocabulary: conforms, rename, leave (paused, zero spend).
Then a 3-sentence summary: the share of spend on non-conforming names in dollars first, then the field that was most inconsistent, then the dependencies to update before renaming.
