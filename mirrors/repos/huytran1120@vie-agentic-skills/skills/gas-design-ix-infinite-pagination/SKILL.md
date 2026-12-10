---
name: gas-design-ix-infinite-pagination
description: Use for /gas-design-ix-infinite-pagination. Use when choosing between pagination, load more, and infinite scroll for feeds, search results, and catalogs, and implementing each without breaking footers, position, or accessibility.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Pagination, load more, or infinite scroll

## Choose

| Content and goal | Pattern |
|---|---|
| Goal-oriented search, comparison, returning to an item | Pagination |
| Browsing with occasional depth, footer needed | Load more button |
| Endless feeds of similar items, casual browsing | Infinite scroll |

## Rules

- **Infinite scroll**: keep the scroll position on back navigation, update the URL as pages load, provide a way to reach the footer, and announce new items politely.
- **Load more**: a real button with a count ("Show 20 more"), move focus to the first new item.
- **Pagination**: page numbers plus previous and next, current page with `aria-current="page"`, results count.
- Virtualize very long lists (`gas-design-react-performance`).

## Checklist

- [ ] Pattern chosen by task
- [ ] Position restored on back
- [ ] Footer reachable
- [ ] New content announced and focus handled

## Sources

- Nielsen Norman Group, Infinite Scrolling: When to Use It, When to Avoid It: https://www.nngroup.com/articles/infinite-scrolling-tips/
