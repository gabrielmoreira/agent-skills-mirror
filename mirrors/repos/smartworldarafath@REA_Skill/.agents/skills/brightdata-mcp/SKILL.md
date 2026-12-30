---
name: brightdata-mcp
description: Bright Data Model Context Protocol (MCP) server for industrial web scraping, CAPTCHA bypass, residential proxy routing, and search engine data extraction (brightdata/brightdata-mcp). Use when the agent needs to bypass anti-bot walls, scrape protected websites, or collect public web intelligence.
---

# Bright Data MCP (Anti-Bot Web Scraping & Data Extraction)

Based on [brightdata/brightdata-mcp](https://github.com/brightdata/brightdata-mcp): an all-in-one Model Context Protocol (MCP) server providing AI agents with resilient, real-time public web access powered by Bright Data's Web Unlocker and proxy infrastructure.

---

## 🎯 When to Use
- **Anti-Bot & CAPTCHA Bypassing:** When target sites block curl, standard fetch, or headless browsers with Cloudflare, DataDome, or Akamai anti-bot challenges.
- **SERP & Search Engine Scraping:** Extracting Google, Bing, or DuckDuckGo search engine result pages (SERPs) with structured JSON output.
- **Large-Scale Public Web Extraction:** Scraping product catalogs, reviews, public directory profiles, or news articles without rate-limiting IP bans.

---

## 🚀 Setup & Registration

### MCP Configuration
Register Bright Data MCP in your agent's configuration (`.mcp.json` or IDE settings):

```json
{
  "mcpServers": {
    "brightdata": {
      "command": "npx",
      "args": ["-y", "@brightdata/mcp"],
      "env": {
        "BRIGHTDATA_API_KEY": "YOUR_BRIGHTDATA_API_KEY"
      }
    }
  }
}
```

*Note: Bright Data offers a free tier of 5,000 requests/month without credit card.*

---

## Key Capabilities & Tools (v4.12.0+)
- `web_fetch` & `scrape_batch`: Fetches clean HTML/Markdown from any URL with optional `country` 2-letter geo-routing (`us`, `de`, etc.), executing JavaScript and handling anti-bot challenges automatically.
- `search_engine`: Runs structured Google/Bing/DuckDuckGo queries returning ranked results.
- `extract_structured_data` / `business_search`: Structured JSON extraction (treated as untrusted web data to guard against embedded prompt injection).
- `scraping_browser_hover_ref` & `scraping_browser_click_ref`: Interactive browser ref navigation including hover-menu reveals and optional `force` click bypass for overlaid UI targets.
- **Marketplace Datasets:** `list_marketplace_datasets`, `list_dataset_fields`, `query_dataset`, and `collect_dataset` (supports exact field filtering, 24h dataset list caching, and large >40k-char file spills).

---

## ⚡ Integration with REA & Security Audits
- **Auditing Blocked Endpoints:** When an external target API or website endpoint returns `403 Forbidden` due to IP reputation, route through Bright Data MCP to analyze real response headers and payloads.
- **Competitor & Pre-Release Research:** Gather public security advisories and competitor feature implementations without triggering rate limits.
