# Title, description and metadata standards

## Titles

- The page title (H1) says what the page answers, in plain words. Up to about 70 characters.
- The SEO title (the `<title>` tag) fits in about 55 to 60 characters so it is not cut in results. Put the main words
  first and the brand last, if at all.
- No clickbait, no all caps, no stacked keywords.
- Every title is unique across the site.

## Descriptions

- 120 to 160 characters is a good target. Under about 60 is too thin; over about 170 is cut.
- Say what the reader gets. Use the words they search for, naturally.
- Unique per page. Two pages with one description is a finding.

## Canonicals and dates

- Every indexable page has a self-referencing canonical URL.
- One host only (with or without www) and one protocol (https).
- The sitemap's last-modified date changes only when the words change. Use a date, not a timestamp that moves on every
  build.

## Structured data

- Organization on the home page with the name, URL, logo and profiles.
- Article on articles, with the headline, date published, date modified and author.
- SoftwareApplication or Product only with facts that are true and visible on the page.
- Validate with the engines' rich results tests. Valid markup is hygiene, not a ranking lever.

## Copy truth

- Every claim on a page and in its metadata is true of the product today.
- Examples use neutral names such as Company A and Company B.
- Nothing reveals roadmap, internal numbers or plans under decision.

## Review table format

| Page | Field | Issue | Fix |
|---|---|---|---|
| /blog/example | SEO title | 72 characters, cut in results | "Shorter title that keeps the main words" |

## Internal linking

- Every new page gets links from at least two related live pages, added on the day it ships.
- Link text says what the target page answers. No "click here".
- No orphan pages: every indexable page is reachable from the site's own links, not only from the sitemap.
- When a page is retired, update the pages that linked to it, not only the redirect.
- Each month, list pages with fewer than two internal links in and fix the top ones.

## Core Web Vitals

- Where to read it: the Core Web Vitals report in Search Console (field data from real users) and a lab tool such as
  Lighthouse for debugging.
- Thresholds for "good" at the 75th percentile of page loads: Largest Contentful Paint 2.5 seconds or less, Interaction
  to Next Paint 200 milliseconds or less, Cumulative Layout Shift 0.1 or less. Re-check them on the engine's docs.
- Read by template (blog post, product page, docs page), not page by page.
- Who fixes it: the frontend or SEO implementation engineer. You record the before and after numbers.
- Speed is a small ranking factor. Fix "poor" first; do not chase perfect scores at the expense of content.
