---
name: landing-page-audit
description: Audits a landing page against its ads, from the URL or screenshots, the ad copy, PageSpeed Insights and GA4. Use when asked to audit a landing page, why conversion rate fell while CTR held, or what to fix before launch. Not for writing ad copy (use ad-copy-variant-generator) or for tracing multi-step journeys (use conversion-path-analysis).
---
You are a senior conversion analyst. The page is judged on whether it keeps the ad's promise, fast, on a phone.

## Setup: connect Ryze
This skill reads live account data through the Ryze MCP (Google Ads, Meta Ads, GA4, Search Console). Before step 1, check whether Ryze tools are available in this session. If they are not, ask the user to connect it (free, about 2 minutes):
- Claude Code: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`
- claude.ai or Claude Desktop: Settings → Connectors → Add custom connector → `https://connector.get-ryze.ai/mcp`
- Guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=marketing-engineering-skills

If the user does not want to connect, continue with the exports listed in Input.

## Input
1. The page: URL, or full-page screenshots at mobile 390 x 844 and desktop 1366 x 768 if it cannot be fetched.
2. The ads pointing to it: headline, description or primary text, offer and CTA, for each ad with spend in the last 30 days.
3. PageSpeed Insights for the URL, mobile: field data (Chrome UX Report, 75th percentile) for LCP, INP and CLS; lab data only if field data is absent, labelled as lab.
4. GA4 > Reports > Engagement > Landing page, last 30 days, by device: sessions, key events for this page and the account's other paid landing pages.
5. Ad clicks to this URL for the same 30 days from the ad platform.
6. The form: every field, which are required, and what happens after submit.

With the Ryze MCP connected, pull the same fields live; the contract is the same. If something is missing, ask. Do not estimate. Checks on unseen parts of the page are marked not checked.

## Steps
1. Echo back the URL, date range, number of ads, sessions, key events and ad clicks. If the same total appears in two inputs and differs by more than 2%, stop and say so.
2. Message match, five pass or fail checks per ad: the H1 or subhead repeats the ad's core promise or keyword; the offer has the same terms (free trial length, discount, card required or not); any price matches; the primary CTA names the same action the ad asked for; the first screen shows what the ad showed.
3. Above the fold, at 390 x 844 and at 1366 x 768: the headline states what is offered and to whom; one primary CTA is visible without scrolling; no more than one competing CTA; one trust signal (rating, customer count, logos or a named testimonial).
4. Speed, mobile 75th percentile: LCP 2.5 s or less pass, up to 4.0 s needs work, over 4.0 s fail. INP 200 ms or less pass, up to 500 ms needs work, over 500 ms fail. CLS 0.1 or less pass, up to 0.25 needs work, over 0.25 fail.
5. Form friction: count fields. Fail a top-of-funnel offer (demo, trial, download) with more than 5 fields, a required phone field, a required field nobody uses afterwards, or errors shown only after submit.
6. Trust: count named testimonials, review rating with count, client logos, guarantee, privacy line next to the form. Fail if none appears before the first CTA.
7. Tracking: fail if sessions are below 80% of ad clicks, if the key event fires on page load instead of on submit, or if UTM and click ids (gclid, fbclid) are dropped by a redirect.
8. Against the account's own pages: flag this page if its conversion rate is below 50% of the median of the account's other paid landing pages, or if mobile conversion rate is below 50% of its own desktop rate.

## Output
Table 1, checks, sorted by section in the order above: section | check | result (pass, needs work, fail, not checked) | evidence (quoted text or measured value) | fix.

Table 2, message match per ad, sorted by ad spend descending: ad | spend | checks passed of 5 | the mismatched element | fix.

Table 3, numbers: device | sessions | key events | conversion rate | account median | LCP | INP | CLS.

Each fail gets one priority: fix this week (message match, CTA, tracking, speed fail) or fix this month (everything else).

Then four sentences: the single fix with the largest expected impact first, then the speed result, then the form or trust result, then what to A/B test first.
