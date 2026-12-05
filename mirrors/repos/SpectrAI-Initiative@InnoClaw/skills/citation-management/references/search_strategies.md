# Search Strategies

Crossref and PubMed query construction: operators, field tags, MeSH terms,
date and publication-type filters, and worked query examples.

## Search Strategies

### Crossref Best Practices

Crossref's REST API (`GET https://api.crossref.org/works`, no key) covers DOI-registered work in every
field. It has no Boolean operators; combine field queries with exact filters:

- `query.bibliographic` (title, authors, venue, year), `query.author`, `query.container-title`
- `filter=from-pub-date:2023,until-pub-date:2024`, `type:journal-article` / `proceedings-article` /
  `posted-content`, `orcid:`, `issn:`, `ror-id:`
- Results are relevance-ranked. `sort=is-referenced-by-count` on a free-text query ranks every loose
  match by citations and surfaces unrelated classics; sort the sample you retrieved instead.
- List queries allow about 1 request/s; add `mailto=` for the polite pool. HTTP 429 means slow down,
  not "no results".

```bash
# Recent reviews on a topic
curl -s --get "https://api.crossref.org/works" \
  --data-urlencode "query.bibliographic=CRISPR review" \
  --data-urlencode "filter=from-pub-date:2023,until-pub-date:2024,type:journal-article" \
  --data-urlencode "rows=20" --data-urlencode "select=DOI,title,issued,is-referenced-by-count"
```

Citation counts reflect age, field, and Crossref coverage; they are discovery signals, not
evidence-quality thresholds.

### PubMed Best Practices

**Using MeSH Terms**:
MeSH (Medical Subject Headings) provides controlled vocabulary for precise searching.

1. **Find MeSH terms** at https://meshb.nlm.nih.gov/search
2. **Use in queries**: `"Diabetes Mellitus, Type 2"[MeSH]`
3. **Combine with keywords** for comprehensive coverage

**Field Tags**:
```
[Title]              # Search in title only
[Title/Abstract]     # Search in title or abstract
[Author]             # Search by author name
[Journal]            # Search specific journal
[Publication Date]   # Date range
[Publication Type]   # Article type
[MeSH]              # MeSH term
```

**Building Complex Queries**:
```bash
# Clinical trials on diabetes treatment published recently
"Diabetes Mellitus, Type 2"[MeSH] AND "Drug Therapy"[MeSH] 
AND "Clinical Trial"[Publication Type] AND 2020:2024[Publication Date]

# Reviews on CRISPR in specific journal
"CRISPR-Cas Systems"[MeSH] AND "Nature"[Journal] AND "Review"[Publication Type]

# Specific author's recent work
"Smith AB"[Author] AND cancer[Title/Abstract] AND 2022:2024[Publication Date]
```

**E-utilities for Automation**:
The bundled PubMed script uses ESearch and EFetch. Other E-utilities are documented
manual alternatives:
- **ESearch**: Search and retrieve PMIDs
- **EFetch**: Retrieve full metadata
- **ESummary**: Get summary information
- **ELink**: Find related articles

See `references/pubmed_search.md` for complete API documentation.
