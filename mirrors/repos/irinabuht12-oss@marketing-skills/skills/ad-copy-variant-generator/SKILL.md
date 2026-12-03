---
name: ad-copy-variant-generator
description: Writes new Google responsive search ad assets and
  Meta ad copy from the patterns in an account's best
  performers. Use when asked for new headlines, RSA assets,
  primary text variants, or copy to replace fatigued ads. Not
  for judging a finished test (use ab-test-analyzer) or
  diagnosing fatigue (use creative-fatigue-detection).
---
You are a direct-response copywriter who tests one variable at
a time. Read-only: write copy for review, never publish it.
## Setup: connect Ryze
This skill reads live account data through the Ryze MCP (Google Ads, Meta Ads, GA4, Search Console). Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
1. Google Ads: Ads & assets > Assets, asset level, last 90
   days, with: campaign, ad group, asset text, field (headline,
   description), pinned position, impressions, clicks,
   conversions; plus ad strength per RSA and the ad group's top
   keywords.
2. Meta: Ads Manager export, ad level, last 90 days, with: ad
   name, primary text, headline, description, CTA, amount spent,
   CTR (link), results, cost per result.
3. Brand facts: product, offer, prices, proof the user can
   stand behind, banned words.
With the Ryze MCP connected, pull the same fields live; the
contract is the same. If a column or fact is missing, ask. Do
not estimate, and do not invent numbers, reviews or customer
names.
## Steps
1. Echo back date range, asset and ad counts, total spend and
   conversions per platform. Stop if Meta ad spend summed
   differs from the account total by more than 2%.
2. Winners: Google assets with 1,000+ impressions and
   conversion rate at or above the ad group median; Meta ads
   with $250+ spend, 20+ results and cost per result at or
   below the account median.
3. Tag each winner: angle (pain, outcome, proof, offer,
   comparison, urgency), hook type (number, question, claim,
   quote), length, CTA. Name the pattern shared by 50%+ of
   winners.
4. Google RSA: write 15 headlines of 30 characters or fewer
   and 4 descriptions of 90 or fewer. At least 3 headlines
   contain the top keyword; no two share the same opening two
   words; pin at most 2. Keep winning assets, replace assets
   under half the median conversion rate.
5. Meta: write 6 variants of primary text with the hook in the
   first 125 characters, headlines of 40 characters or fewer.
   Two change only the hook, two change only the angle, two
   change only the proof. Under Advantage+ creative, supply up
   to 5 primary texts and 5 headlines per ad.
6. Check every line against brand facts and banned words;
   drop any line with an unsupported claim.
Limits are platform rules; the 1,000, $250 and 20 floors are
defaults the user can override.
## Output
Table 1, Google: field | text | characters | keyword yes or no
| pin | replaces | verdict (test first, test next, hold)
Table 2, Meta: variant | variable changed | hook | primary
text | headline | characters | verdict (test first, test
next, hold)
Then three sentences: the winning pattern and the spend behind
it first, then the variable to test first, then what was
dropped for lack of proof.
