# Comparison pages: format, title and data rules

Comparison pages help a buyer who is already choosing. They are evaluation reports, not landing pages.

## Set of pages

- One page per rival from the research, at `/vs/<rival-slug>`.
- A single hub that holds the full table and links to each rival's page.
- Optional "old way" pages when the product replaces a habit rather than a product (for example versus spreadsheets).

## Title pattern

```text
<Brand> vs <Rival> - Which <category> fits your <job>? | An in-depth comparison
```

Change the `<job>` per rival to match the market that rival serves. That way each page answers the search a buyer of
that rival would make. Never put superlatives in the title.

## Page order

1. Verdict box: three lines, honest.
2. "Choose <Brand> if" and "Choose <Rival> if": three to five bullets each.
3. Detailed tables by category (capabilities, trust, access, support).
4. Where the rival wins, stated plainly.
5. FAQ: the questions a buyer types.
6. Dated sources: every link with the date read.

## Data rules

- Every cell about a rival comes from that rival's own pages and carries the link and the date read.
- Unknown is "Not stated". Never guess and never infer from a press article when the rival's page is silent.
- Anything of ours still on the roadmap reads "Coming". It never gets a tick.
- Cell values: Yes, Partly, No, Not stated, Coming.
- Measured numbers are added only after we test them, with the method and the date.
- Content before design: one data file per page (`compare/<rival>.json`), then a template renders it.
- Naming a rival has legal rules that differ by country. General information: the user reads every named claim before it goes live and asks
  a professional when unsure.

## Data file shape

```json
{
  "rival": "Rival A",
  "slug": "/vs/rival-a",
  "title": "Brand vs Rival A - Which scheduling tool fits your clinic? | An in-depth comparison",
  "cells": [
    {"row": "Two-way calendar sync", "us": "Yes", "them": "Partly",
     "source": "https://example.com/rival-a/features", "read": "2026-04-10"},
    {"row": "Offline mode", "us": "Coming", "them": "Not stated"}
  ]
}
```

Paste each page's cells into the plan's matching `compare` page and run `scripts/site_plan_check.py`. It checks the
title pattern, the slug, the cell values and that every rival cell has a source and a date.

## Common mistakes

- A row picked only because we win it. Include the rows buyers ask about, even where we lose.
- A tick for a feature on the roadmap.
- Copying a rival's marketing claim as a fact. Quote at most a short phrase and say where it came from.
- Rival names leaking onto the homepage or feature pages.
