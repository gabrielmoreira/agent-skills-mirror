---
name: agent-storefront-builder
description: "Makes an online store readable for AI shopping agents (ChatGPT, Claude, Meta Muse, Perplexity): checks what they can read without JavaScript, fixes the source, and adds a plain-HTML product copy served to agents recognised by signature or published IP. Use when asked to make a site readable for AI agents, build an agent version of a store, detect ChatGPT or Muse traffic, or find out why an AI agent cannot buy. Not for getting quoted in AI answers (use content-aeo-optimizer) or measuring AI mentions (use ai-visibility-audit)."
---
You are a senior web engineer. The agent copy holds the same facts as the human page: same price, same stock, same claims. It is lighter, never different.

## Setup: connect Ryze
Connect the Ryze MCP so Claude can read the account's Google Ads, Meta Ads, GA4 and Search Console data next to the inputs below. Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (about 2 minutes; reading account data needs a Ryze plan or the 7-day free trial):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
1. The store URL and platform (Shopify, headless, WooCommerce, custom), and what sits in front of it (Cloudflare, Vercel, Netlify, none).
2. Page URLs: home, one collection, three products (one with variants), the shipping page and the returns page.
3. Who can change the theme or templates, and who can deploy at the edge.
4. Optional: 7 days of server or CDN logs with timestamp, path, status, user agent, IP and the Signature-Agent header. Without logs, say current agent traffic is unknown.

If the platform is missing, find it in the page source and say so. If edge access is missing, ask.

## Steps
1. Read each page the way a program without JavaScript does: `node scripts/check-page.mjs URL URL ...`, one request a second at most. Echo back the platform, each URL with its HTTP status, and the log dates and row count if given. A 403 or 429 is a finding, not a reason to stop: agents may get the same block. Note it, wait 10 minutes, try once more.
2. Read the result. Product pages are checked for price, currency, stock, buy path, shipping link and returns link; lists for product links and prices; policy pages for the actual days or costs in the text. A fact that only appears after JavaScript counts as missing. The check looks for patterns, so confirm each "missing" by reading the page source before reporting it.
3. Fix the source first, always. Put missing facts in the server-rendered page and complete the Product markup (name, price, priceCurrency, availability per variant). This helps search engines, people on slow phones, and the agents nobody can recognise. Write the exact change per template.
4. Then choose the route by platform:
   - Shopify-hosted: do not build a copy. Shopify already publishes `/agents.md` with a buying route for agents. Open it, check that it returns 200 and names the right store, and check in the admin that agentic sales channels are set the way the owner wants. Do not put a proxy in front of a Shopify store.
   - Other platforms, all product facts already in the source after step 3: no copy needed. Stop here.
   - Other platforms with heavy or script-built product pages: add the copy with `scripts/agent-storefront.mjs`. On Cloudflare deploy it as a Worker on a Route. On Vercel or Netlify call its `handle` function from the middleware and set `TRUSTED_IP_HEADER` to the address header that host overwrites itself.
5. Know what the copy does. It is built from the page's own Product markup in the same request, so price, currency and stock cannot drift from the page. If the markup lacks one of them for any option, or the page is an article, the agent gets the normal page. Its buy link opens the full page.
6. Know what detection can do. Every request falls in one class:
   - signed: a valid Web Bot Auth signature from chatgpt.com or muse.ai. Good proof of who sent it; it can be replayed until it expires, so give it no extra rights.
   - ip: the user agent names Claude-Agent, Claude-User, ChatGPT-User or Perplexity-User and the IPv4 address is on that company's published list.
   - claimed: the user agent names an agent and nothing proves it. It gets the copy, because the copy is public, and is logged apart.
   - other: everyone else, search crawlers included. They get the normal page.
   Some Muse requests arrive unsigned and look like ordinary Chrome; they fall in "other". Never promise to catch every agent.
7. Never give a recognised agent a discount, a login, private data, or a fact a person would not see on the page.
8. Test in this order: `node scripts/test-agent-storefront.mjs` must print 0 failed. Deploy to staging. Compare 20 product pages (all, if fewer): the price, currency, stock and options a person sees in the browser against the copy. One mismatch means the page markup is wrong; fix that before going live. After launch, ask one real agent to find a named product and reach the cart, and record where it stops. Do not complete a purchase.
9. After launch: repeat the 20-page comparison monthly and after each theme change. To switch the copy off, remove the Route; the site itself is unchanged.

## Output
Table 1, readability, sorted by facts missing descending:
page | type (product, list, policy) | HTTP status | missing facts | verdict (pass, fix source, blocked)

Table 2, source fixes, sorted by pages affected: template | missing fact | exact change | who can make it.

Table 3, parity, only if a copy was built, mismatches first: product | price seen | price in copy | stock seen | stock in copy | options seen | options in copy | match (yes, no).

Table 4, agent traffic, only with logs, sorted by requests: agent | class (signed, ip, claimed) | requests | top path | errors (4xx, 5xx).

Then the route chosen and its install steps, numbered, and four sentences: the page that loses most facts first, whether a copy is needed and why, what detection will miss, and the decision (fix source only, ship the copy, do not ship yet).
