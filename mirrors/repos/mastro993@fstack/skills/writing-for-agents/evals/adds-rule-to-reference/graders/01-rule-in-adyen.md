---
type: llm
focus: trace
weight: 1
---

references/adyen.md now says to deduplicate Adyen notifications on `pspReference` together with `eventCode`, and gives the reason: AUTHORISATION and CAPTURE share a pspReference.
