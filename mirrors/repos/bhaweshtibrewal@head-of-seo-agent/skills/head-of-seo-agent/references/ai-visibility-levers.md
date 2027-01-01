# AI visibility levers, in order

Use this to rank work. "Google" below is its [guide to generative AI features](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), read on 31 December 2026. Rows without
a link are our own rule of thumb. Re-check each quarter.

## 1. Be readable at all

- Pages return 200 to real crawlers, render their main text on the server and are in the sitemap.
- The site is verified in Google Search Console and Bing Webmaster Tools, and pages are indexed in both.
- Google: a page "must be indexed and eligible to be shown in Google Search with a snippet" to appear in its AI features. Nothing
  more is asked.
- Copilot answers from Bing's index. Which index other assistants use is mostly not published: treat a claim about it as opinion.
- Check: `scripts/ai_doors.py` finds the setting that shuts an assistant out.
- Check: a firewall or bot protection that challenges good crawlers can silently block you. Test with the engines' own
  URL inspection tools, never by spoofing a crawler.

## 2. Answer real questions with substance

- One page per real question, in the words people type.
- The direct answer in the first paragraph. The detail below it.
- Define each key term in one quotable sentence.
- Cite primary sources. Show real examples, numbers you can back and steps someone can follow.
- Avoid scaled near-duplicate pages. Engines treat mass templated content as spam.

## 3. Be mentioned by others

- Directories and registries in your category.
- Public repos, docs and integrations that name you.
- Independent articles, comparisons and reviews.
- Video. Walk-throughs on video platforms are often cited.
- Communities, where a real person posts in their own voice.
- Bought or fake mentions do not help. Google: "seeking inauthentic 'mentions' across the web isn't as helpful as it might seem."
- Whether honest mentions make an assistant name you is not said by any engine we read. Opinion, worth doing for buyers anyway.

## 4. Say the same thing everywhere

- One plain definition of the product and one capability list.
- The same on the site, every listing, every profile and the docs.
- An assistant that sees three different descriptions may skip you or blend you with a competitor.

## Not levers on their own

| Tactic | What the source says | Keep it? |
|---|---|---|
| llms.txt | Google: "Google Search ignores them." No harm, no help there. Other services may read it | If cheap and true |
| Schema markup for AI answers | Google: "Structured data isn't required for generative AI search". It still helps with rich results | Where valid |
| Cutting text into tiny pieces for AI | Google: "There's no requirement to break your content into tiny pieces for AI to better understand it." | No |
| Rewriting for AI, a page for each phrasing | Google: "You don't need to write in a specific way just for generative AI search." | No |
| Many thin pages | Spam risk, and it hides the good ones. Our rule of thumb | No |

## Speed

Go faster by running checks in parallel and picking better questions. Never by publishing more thin pages.
