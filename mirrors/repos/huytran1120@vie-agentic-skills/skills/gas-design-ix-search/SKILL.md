---
name: gas-design-ix-search
description: Use for /gas-design-ix-search. Use when designing search: a visible input, autocomplete and suggestions, results with highlighting, filters and facets, no-results recovery, and the combobox pattern.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Search UX

## Workflow

1. **Visible box** on content-heavy sites, not just an icon. Wide enough for typical queries.
2. **Autocomplete**: suggestions after a short debounce, keyboard navigable with the combobox pattern, matched text highlighted.
3. **Results page**: echo the query, count results, highlight matches, sort by relevance with an option to change.
4. **Facets**: show counts, apply instantly or with a clear Apply, show active filters as removable chips.
5. **No results**: spelling suggestions, broaden filters, popular items, and a way to contact or request.
6. **Keep state in the URL** so results are shareable and the back button works.

```html
<input role="combobox" aria-expanded="true" aria-controls="sugg" aria-autocomplete="list" aria-activedescendant="sugg-2" />
<ul id="sugg" role="listbox">
  <li id="sugg-1" role="option">design tokens</li>
  <li id="sugg-2" role="option" aria-selected="true">design systems</li>
</ul>
```

Prefer a tested primitive for the combobox (`gas-design-react-aria`).

## Checklist

- [ ] Visible search input with a label
- [ ] Combobox keyboard pattern works
- [ ] No-results page helps recovery
- [ ] Query and filters in the URL

## Sources

- Nielsen Norman Group, Search: Visible and Simple: https://www.nngroup.com/articles/search-visible-and-simple/
- WAI-ARIA APG, Combobox Pattern: https://www.w3.org/WAI/ARIA/apg/patterns/combobox/
