# Pages at scale: the quality gate

Template-built pages (tool by format, input by use case) can reach many real queries. Search engines class bulk pages
whose main purpose is ranking, or getting into AI answers, as spam, whether a person or a model wrote them. Every page has to
earn its place.

## The gate

A templated page ships only if it has all four:

1. Its own answer to a query people actually search.
2. A rendered result or worked example, not a description of one.
3. Something usable: a download, a sample, a tool or a code snippet.
4. At least one first-party fact that the other pages in the set do not repeat.

Any combination that misses one of the four folds back into its parent page.

## Near twins

Run `scripts/page_lint.py` over the whole set. It reports pairs that share a large share of their phrasing. Set
the threshold for your own content, start strict and read the flagged pairs by eye. Merge twins or rewrite them so
each says something the other does not.

## Shape rules

- Build two dimensions at most. Three-way combinations explode into thin pages.
- Stay on topic. Pages that ride unrelated trending news dilute what the site is about.
- Do not let one cluster of near-identical pages swallow a large part of the site.
- Every spoke links to its hub, a few siblings and the product or pricing page.
