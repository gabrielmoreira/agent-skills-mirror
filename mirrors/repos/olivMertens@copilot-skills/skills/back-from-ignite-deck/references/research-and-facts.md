# Research and fact-checking (mandatory)

No slide is written before this step is done and logged in `kit/research/facts.md` (template included).
`build.py` enforces it: the log must exist, contain at least one kept source of each mandatory type
(`book-of-news`, `product-blog`, `tech-blog`, `learn`, `sessions`), list every URL used in `sources.json`, and every
content slide must have sources. `--allow-missing` only while drafting.

## Tools
- **Web IQ** first (Microsoft's web index for agents: cited, dated results; MCP server, REST API or SDK, also as the
  Web Search tool in Foundry and Copilot Studio). If it is not configured, use the agent's built-in web search.
- Then **open and read** each page you keep (WebFetch or browser): a search snippet is never a source.

## Mandatory searches (adapt product names; log each one)
| Source type | Where | Example queries |
|---|---|---|
| `book-of-news` | news.microsoft.com/events/<event>/<year>/book-of-news | "<Event> <year> Book of News <product>" |
| `product-blog` | devblogs.microsoft.com, azure.microsoft.com/blog, blog.fabric.microsoft.com, microsoft.com/security/blog | "What's new in <product> <Event> <year>", "<feature> announcement" |
| `tech-blog` | techcommunity.microsoft.com (product blogs, engineering posts) | "site:techcommunity.microsoft.com <product> <Event> <year>", "<feature> deep dive" |
| `learn` | learn.microsoft.com (what's new, concepts, how-to, limits, regions) | "<feature> learn", "what's new in <product>" |
| `sessions` | event session catalog, YouTube replays (BRK/LTG/INV codes) | "<Event> <year> <product> session", "BRK<nnn> replay" |

## Where to look (in this order)
1. **Book of News** of the event (all announcements, official wording).
2. **Product blogs**: "What's new in <product> · <Event> <Year>" (Foundry devblogs, Azure blog, Fabric blog, Tech Community).
   They give the status of each feature (GA, public preview, limited preview) and usually the best GIFs/screenshots.
3. **Microsoft Learn**: "what's new", concept and how-to pages. Use them to settle any doubt on status, limits,
   regions, requirements and "not supported" lists.
4. **Session catalog and YouTube replays** (BRK/LTG/INV codes): find the minute where the demo happens, for replay cards.
5. **Independent recaps** only to spot what matters or caveats; never as the source of a status or a number.

Use Web IQ / web search for discovery, then open each page and read it (WebFetch). Record every claim:

| Claim | Status | Date | Source URL | Checked on |
|---|---|---|---|---|

## Rules
- **No invented facts**: if a status, price, region or date is not on an official page, leave it out or say "check".
- **Double-check what the customer will challenge**: compatibility with their platform (e.g. a Kubernetes flavour other
  than AKS), data residency, pricing, GA dates. Quote the exact Learn wording in the notes.
- **Vendor benchmarks** are presented as "Microsoft's number: a direction, not a promise".
- **Dates**: write absolute dates ("billing from 1 December 2026"), not "next month".
- **Privacy**: never include the customer name, internal project names or people in search queries, URLs or any
  external request. Search for the product and feature only.
- **Links**: every URL in `sources.json`, `links.js` and replay cards must open (HTTP 200) and say what the slide claims.
  For YouTube, confirm the title via `https://www.youtube.com/oembed?url=...`.
- When a source is removed with its slide, move it to the slide that still makes the claim.
