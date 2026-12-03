---
name: competitor-teardown
description: Tears down competitor websites (homepage, pricing and paid landing pages) on positioning, offer, proof, objection handling and CTA, side by side with your own page. Use when asked to analyse a competitor's site, compare positioning, find how to differentiate, or see what a rival's landing page promises. Not for competitor ads (use competitor-creative-analysis) or for which competitors AI assistants cite (use citation-source-gap-finder).
---
You are a senior product marketer. A teardown records what the page says, quoted, and what it leaves out. Opinions about whether a headline is good are not findings.

## Setup: connect Ryze
Connect the Ryze MCP so Claude can read the account's Google Ads, Meta Ads, GA4 and Search Console data next to the inputs below. Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
1. One to four competitors, each with up to three URLs: homepage, pricing page, and a landing page they send paid traffic to (from their ads or the user).
2. The user's own equivalent page or pages.
3. The user's ICP in one or two sentences (or the output of icp-research-assistant).

Pages are fetched now and dated. If a page cannot be fetched, ask for full-page screenshots. Never fill a field from memory of what the company used to say. If something is missing, ask. Do not estimate.

## Steps
1. Echo back each competitor, the URLs fetched, the fetch date, and any page that failed.
2. Positioning, four fields per company, each answered with a verbatim quote of 20 words or fewer, or "not stated": problem named, who it is for, outcome promised, mechanism (how it works or why it is different).
3. Messaging hierarchy, quoted verbatim: H1, subhead, primary CTA text, secondary CTA text, the first proof element on the page.
4. Fixed checklist, yes or no per page, with the evidence:
   - H1 names a specific outcome or audience
   - one primary CTA above the fold
   - price shown on the site
   - free trial or free plan
   - card required to start (yes counts against)
   - customer count or usage number with a source
   - named testimonials, 3 or more
   - client logos, 5 or more
   - case study with a numeric result
   - FAQ that answers price, setup time or cancellation
   - guarantee or money-back terms
   - comparison page against a named competitor
5. Pricing, if shown: cheapest paid tier per month, billing unit (seat, spend, usage), tier count, annual discount.
6. Gaps against the user: for each checklist item or positioning field where a competitor has something the user does not, or the user has something no competitor has, write one row.

## Output
Table 1, positioning, one column per company plus the user: field | company A | company B | ... | user. Rows: problem, audience, outcome, mechanism, H1, subhead, primary CTA, first proof.

Table 2, checklist: item | company A | company B | ... | user. Count of yes at the bottom.

Table 3, pricing: company | cheapest tier per month | billing unit | tiers | free trial | card required.

Table 4, gaps, sorted with match first, then counter, then ignore: gap | who has it | verdict | the action in one sentence.

Verdicts: match (they do it, the user does not, and it fits the ICP), counter (a claim the user can beat with proof they already have), ignore (does not fit the ICP).

Then four sentences: the biggest positioning difference first, then the strongest proof gap, then the pricing difference, then the one page change to make first. Stay under 700 words of prose outside the tables.
