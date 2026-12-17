---
name: pagecite
description: Review PDF sources via the page index and targeted Markdown sections; check formulas, tables and drawings against the original image. Use when looking up, citing and cross-checking PDF sources in this repository.
license: MIT
---

# PageCite – find the right PDF page

First read the [binding skill instructions in the repository](../../../SKILL.md) and follow that procedure. This file makes the same skill discoverable for GitHub Copilot; the procedure is maintained only at the source.

The [bundled tool](../../../scripts/sichtung.py) and its [dependencies](../../../scripts/requirements.txt) live in the repository. Resolve the relative resource paths named there from the folder of the binding `SKILL.md`. Use the full script path for every call.

Cloud agents can only read sources that exist and are shared in their environment. If PDFs or image access are missing, name the missing access and leave the corresponding check open.
