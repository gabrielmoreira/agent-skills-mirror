---
name: gas-cv-document-layout
description: Use for /gas-cv-document-layout. Use when detecting regions on a page such as title, paragraph, table, or figure before OCR.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Document layout

OCR reads a line (`gas-cv-ocr`). Layout says which block that line belongs to. A photo of a page should be unwarped first (`gas-cv-recipe-documents`).

## PaddleOCR 3

Structure analysis is a different pipeline from `PaddleOCR`. In the 3.x docs the class is `PPStructureV3`. The 2.x class was `PPStructure`. Import the one the installed package exports. If both exist, use the 3.x class and its `predict` method.

```python
from paddleocr import PPStructureV3
pipeline = PPStructureV3()
result = pipeline.predict("page.png")
```

If that import fails, open the installed `paddleocr` docs and use the structure class they name. Do not keep calling `PPStructure` on a 3.x install that removed it.

## Tables

A table region needs a cell structure, not only the text lines. If the pipeline returns HTML or a cell grid, keep that. Joining lines with spaces destroys columns.

## Score

Region IoU or a labeled reading-order check on val pages. Text CER alone can look fine while the title is merged into the body.

## Checklist

- [ ] Page is unwarped
- [ ] Structure class matches the major version
- [ ] Tables keep cells
- [ ] Reading order checked on one multi-column page
