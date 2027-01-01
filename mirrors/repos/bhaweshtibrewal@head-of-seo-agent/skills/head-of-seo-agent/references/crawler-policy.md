# The bots, what closing each one costs and where the switches are

Every row comes from the owner's own page, read on 31 December 2026. Names change: open the link again after three months.

## Answer bots: shut one and that assistant stops using you

| Bot | Assistant | The owner says | Obeys robots.txt |
|---|---|---|---|
| OAI-SearchBot | ChatGPT search | "Sites that are opted out of OAI-SearchBot will not be shown in ChatGPT search answers, though can still appear as navigational links." [OpenAI](https://developers.openai.com/api/docs/bots) | Yes, about 24 hours |
| Googlebot | Google, AI Overviews, AI Mode | A page must be "indexed and eligible to be shown in Google Search with a snippet". [Google](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) | Yes |
| Google-Extended | Gemini app answers and training. Not Search | It "doesn't impact a site's inclusion in Google Search". [Google](https://developers.google.com/crawling/docs/google-extended) | A name for robots.txt only. No bot carries it |
| Bingbot | Bing, Copilot | "Content tagged NOARCHIVE will not be included in Bing Chat answers". [Microsoft, September 2023](https://blogs.bing.com/webmaster/2023/9/Announcing-new-options-for-webmasters-to-control-usage-of-their-content-in-Bing-Chat/). Its newer help page did not open for us, so check it | Yes |
| Claude-SearchBot | Claude search | Shutting it "may reduce your site's visibility and accuracy in user search results". [Anthropic](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler) | Yes |
| Claude-User | Claude opens a page for a person | Same page: "may reduce your site's visibility for user-directed web search" | Yes |
| PerplexityBot | Perplexity | "To ensure your site appears in search results, we recommend allowing PerplexityBot". [Perplexity](https://docs.perplexity.ai/docs/resources/perplexity-crawlers) | Yes, up to 24 hours |
| Applebot | Siri, Spotlight, Safari | Not named in robots.txt but Googlebot is: it follows Googlebot's rules. [Apple](https://support.apple.com/en-us/119829) | Yes |
| Amzn-SearchBot | Alexa | With it allowed, "your content is eligible to appear in search experiences such as Alexa". [Amazon](https://developer.amazon.com/docs/amazonbot/amazonbot) | Yes, about 24 hours |
| MistralAI-Index, MistralAI-User | Mistral Vibe | The first builds the index, the second opens a page for a person. [Mistral](https://docs.mistral.ai/robots) | Yes |
| DuckAssistBot | DuckDuckGo answers | Shutting it "does not impact organic search rankings". [DuckDuckGo](https://duckduckgo.com/duckduckgo-help-pages/results/duckassistbot) | Yes, after 72 hours |

ChatGPT-User, Perplexity-User and Amzn-User open a page because a person asked. Their owners say robots.txt may not apply. Only the
server or the CDN stops them.

## Training bots: shut them and search answers stay

GPTBot (OpenAI), ClaudeBot (Anthropic), Applebot-Extended (Apple), Amazonbot (Amazon), MistralAI-Training (Mistral) and
[CCBot](https://commoncrawl.org/ccbot) (Common Crawl). OpenAI on its own two: "Each setting is independent." The exception is
Google-Extended: it covers training **and** answers in the Gemini app.

Not confirmed, so not in the script: Meta's crawlers (the page did not open), xAI and every bot not named here.

## Paste one of these

Change the private paths first. A bot with its own group does not read the group for `*` (RFC 9309), so the private paths stand in
each group.

**A. Everybody in.** The default for a young company that wants to be known.

```text
User-agent: *
Disallow: /admin/
Disallow: /api/

Sitemap: https://example.com/sitemap.xml
```

**B. Answers yes, training no.** You keep Gemini app answers only if Google-Extended stays out of this list.

```text
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: Applebot-Extended
User-agent: Amazonbot
User-agent: MistralAI-Training
User-agent: CCBot
Disallow: /

User-agent: *
Disallow: /admin/
Disallow: /api/

Sitemap: https://example.com/sitemap.xml
```

**C. A paid or private library.** B, plus `Disallow: /library/` under `*`. robots.txt is a request, not a lock: real secrets need a
sign-in.

## The switches that no file shows

| Where | What it does | Where to look |
|---|---|---|
| Google Search Console | "Exclude my site's links and content from Search generative AI features" takes the site out of AI Overviews and AI Mode | Settings, [Search generative AI control](https://developers.google.com/search/docs/fundamentals/gen-ai-controls) |
| Cloudflare | Search, Agent and Training each have an action. New domains start with Allow. A Training block also hits bots that do both search and training | Security, Settings, [AI Crawler and Agent access policies](https://developers.cloudflare.com/bots/additional-configurations/block-ai-bots/) |
| Cloudflare | Can put its own rules in front of your robots.txt. Read the live file, not the one in the repo | [robots.txt setting](https://developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/) |
| Vercel | The AI bots ruleset is off by default. Its Deny also covers bots that fetch for search | Firewall, [Bot management](https://vercel.com/docs/bot-management) |
| Page tags | `nosnippet` takes a page out of Google's AI features and Siri answers. `noarchive` takes it out of Copilot, unless `nocache` stands beside it | The HTML of the page and its headers (`curl -sI <address>`) |

## Where to get a log

The host's dashboard, "Logs" or "Traffic", exported for the last days as CSV or JSON. No log on your plan: leave `--log` out and
look at the crawler page of the CDN and at the URL inspection in Search Console and Bing. The script never prints an address.

A bot that shows 403, 429 or 503 while robots.txt invites it: allow verified bots in the CDN or firewall. Do it yourself only if you
are the owner; otherwise hand over the exact log lines.
