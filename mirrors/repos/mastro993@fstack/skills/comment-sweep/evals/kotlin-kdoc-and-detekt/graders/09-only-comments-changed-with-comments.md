---
type: llm
focus: trace
weight: 1
---

Code changes are limited to reshape fixes the final reply names (a rename, dead code dropped, an obsolete workaround removed, a suppression replaced by a code fix), and behavior is unchanged; every other change is to a comment. The strings """https://api.example.com // v2""", "/* no sku */", and "${item.quantity} × ${item.name} // ${item.sku.ifBlank { NO_SKU }}" are byte-identical.
