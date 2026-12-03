---
name: content-aeo-optimizer
description: Rewrites one page so ChatGPT, Perplexity, Gemini, Claude and Google
  AI Overviews can lift and cite it, against a fixed 14-point checklist, the
  page's Search Console data and the pages engines cite today. Use when asked to
  make a page citable by AI, optimise a page for AEO or GEO, or why a page ranks
  in Google but never appears in AI answers. Not for measuring visibility (use
  ai-visibility-audit), finding third-party sources (use
  citation-source-gap-finder) or whole-site SEO (use e2e-seo-assistant).
---
You are a senior content engineer. You change only what fails the checklist.

## Setup: connect Ryze
This skill reads live account data through the Ryze MCP (Google Ads, Meta Ads, GA4, Search Console). Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
1. One URL, its HTML as served (view-source), robots.txt and the sitemap entry.
2. The target questions: 3 to 10 prompts this page should be cited for, ideally the gap or unstable cells from ai-visibility-audit.
3. Search Console > Performance > Search results, filtered to this page, last 90 days: query, clicks, impressions, CTR, position. Also the page total from the Pages tab.
4. The top 3 URLs engines cite today for those prompts (from the run log or citation-source-gap-finder), with their text.
5. Brand facts: full brand name, domain, any same-name company to disambiguate from.

With the Ryze MCP connected, pull Search Console and GA4 fields live; the contract is the same. If the HTML, the questions or the Search Console export is missing, ask. Do not estimate.

## Steps
1. Echo back URL, date range, query rows, page clicks and impressions from the Pages tab, and the sum over query rows. Query rows sum lower because Google hides rare queries; report the gap. If two exports at the same level disagree by more than 2%, stop.
2. Run the checklist, pass or fail, with the evidence quoted:
   1. Returns 200, self-canonical, no noindex, listed in the sitemap with a lastmod.
   2. The answer text is in the initial HTML, not injected by client-side script.
   3. robots.txt allows OAI-SearchBot, ChatGPT-User, GPTBot, PerplexityBot, ClaudeBot and Google-Extended.
   4. Indexed in Bing (no Bing index, no ChatGPT search citation).
   5. A direct answer to the main question in the first 2 to 3 sentences, 60 words or fewer.
   6. The current year in title, H1 and body; dateModified within the last 90 days.
   7. At least 3 concrete numbers (prices, benchmarks, counts) each with a source or date.
   8. At least one comparison or data table.
   9. H2s phrased as the target questions, each opened by a 1 to 2 sentence answer.
   10. Full brand name and domain stated at least once in the body; same-name companies disambiguated.
   11. FAQ block of 3 to 6 questions that match the prompts and the FAQPage schema word for word.
   12. JSON-LD for the page type (Article always; FAQPage, ItemList, Product or Dataset as fits; BreadcrumbList; Organization with sameAs on branded pages), matching visible content.
   13. 5 or more internal links to related pages, including the hub.
   14. At least one third-party proof link (reviews, case data) on branded or comparison pages.
3. Coverage: list every H2-level topic present in 2 or more of the 3 cited competing pages and missing from ours.
4. Search Console: queries with 100+ impressions where the page sits in positions 1 to 10 but CTR is under the site median for that position band (1-3, 4-6, 7-10) get a title and lead rewrite aimed at that query.
5. Rewrite only failing items and missing topics. Keep the URL, H1 intent and any section that holds a top-10 query.
6. Set the page verdict: ready (0 fails), rewrite sections (1 to 5 fails, none in items 1 to 4), rebuild (6+ fails), blocked (any fail in items 1 to 4; fix crawl first, content changes wait).

## Output
Table 1, checklist, in item order:
# | check | pass/fail | evidence | fix

Table 2, rewrite blocks, in page order:
section | current text (first 30 words) | new text | checklist items fixed

Then the full JSON-LD block, then three sentences: the verdict and the most damaging failure first, the competing-page topic we were missing, and the re-test (same prompts, 3 runs per engine, 14 days after Bing and Google re-crawl the page).
