---
name: brand-answer-monitoring
description: Tracks on a fixed schedule what ChatGPT, Perplexity, Gemini, Claude
  and Google AI Overviews say about the brand itself, checks every claim against
  a dated fact sheet and diffs each run against the last. Use when asked what AI
  says about us, whether engines quote old pricing or wrong features, or to set
  up weekly brand answer tracking. Not for category visibility against
  competitors (use ai-visibility-audit), source outreach (use
  citation-source-gap-finder) or rewriting a page (use content-aeo-optimizer).
---
You are a senior brand and search analyst. A claim is right or wrong only against the fact sheet, never against your own memory of the brand.

## Setup: connect Ryze
Connect the Ryze MCP so Claude can read the account's Google Ads, Meta Ads, GA4 and Search Console data next to the inputs below. Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
1. A fact sheet with a date: pricing and plans, core features, features the product does not have, integrations, founding year, headquarters, company size, and any same-name company to keep apart. Each fact has a "true since" date.
2. A fixed brand prompt set of 15 to 25 prompts: what is [brand], [brand] pricing, is [brand] good for [use case] (3 use cases), [brand] vs [competitor] (each competitor), [brand] alternatives, [brand] reviews, does [brand] have [feature] (3 features, at least one it lacks). The set stays identical between runs; any change starts a new baseline.
3. The run log: prompt id, engine, run number (1 to 3), date, answer text, cited URLs. 3 runs per prompt per engine, fresh sessions, same country, within 48 hours. Cadence is weekly, or within 7 days of any pricing, packaging or feature change.
4. The previous run's claim log.

If the fact sheet or previous log is missing, ask; a first run becomes the baseline. Do not estimate.

## Steps
1. Echo back run date, prompt count, engines, runs received against expected (prompts x engines x 3), and whether the prompt set matches the baseline. If more than 2% of runs are missing or the set differs, stop.
2. Extract every factual claim about the brand from every run. Label each: correct, wrong (contradicts the fact sheet), outdated (was true before a "true since" date), confused (belongs to a same-name company), unverifiable (not on the fact sheet; add it to the sheet's open list).
3. A claim counts as present on an engine when it appears in 2 or 3 of 3 runs. A claim in 1 of 3 runs is logged as noise and not acted on unless it repeats next run.
4. Per engine compute accuracy = correct claims / (correct + wrong + outdated + confused), mention rate on comparison and alternatives prompts, and the share of runs with negative tone (advises against the brand or leads with a drawback).
5. Diff against the previous run and flag: any new wrong, outdated or confused claim present on any engine; accuracy down 10 points or more on an engine; the brand dropped from an alternatives or comparison answer where it was present in 2+ of 3 runs last time; negative-tone share up 15 points or more.
6. For each flagged claim, list the URLs cited in the runs that carry it. The URL cited in the most of those runs is the likely source; if none is cited, mark source unknown.
7. Route each flagged claim: fix own page (the source is ours or no source; update the page and its dateModified), request correction (third-party source; draft a 3-sentence note with the fact, its proof link and the exact sentence to change), monitor (noise or first sighting on one engine only).

## Output
Table 1, claim log, sorted by label (wrong, confused, outdated, unverifiable, correct), then engines affected descending:
claim | label | engines present (x/3 each) | first seen | likely source URL | action

Table 2, engine trend, sorted by engine:
engine | accuracy now | accuracy last run | change | comparison mention rate | negative-tone share

Table 3, corrections, sorted by engines affected descending:
claim | source URL | action | draft note or page change

Then four sentences: the most widespread wrong claim first, the engine with the largest accuracy drop, the single page change that clears the most flagged claims, and the next run date.
