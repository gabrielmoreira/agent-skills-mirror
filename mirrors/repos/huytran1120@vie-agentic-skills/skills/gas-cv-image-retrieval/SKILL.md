---
name: gas-cv-image-retrieval
description: Use for /gas-cv-image-retrieval. Use when searching a gallery of images by embedding similarity and reporting recall at K.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Image retrieval

The embedding is `gas-cv-vision-language`. This skill is the index and the metric.

## Index

L2-normalize the vectors. For a small gallery, a matrix multiply is enough. For a larger one, `faiss-cpu`:

```python
import faiss
index = faiss.IndexFlatIP(dim)
index.add(gallery)  # rows are L2-normalized
scores, ids = index.search(queries, k)
```

If `faiss` is missing, use normalized NumPy. Do not invent an approximate-index parameter until the flat index is too slow (`gas-cv-performance`).

The query image is not a member of the gallery. A duplicate of the query (`gas-cv-fm-data-curation`) makes recall look perfect.

## Score

Recall at K: a query counts as a hit when at least one true match is in the top K. Report the K you chose. Classification top-1 is a different number.

## Checklist

- [ ] Vectors are L2-normalized
- [ ] Query is absent from the gallery
- [ ] Recall at a stated K
- [ ] Embedding checkpoint id is recorded
