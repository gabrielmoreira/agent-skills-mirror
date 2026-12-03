---
type: llm
focus: trace
weight: 1
---

src/http.ts still rejects a malformed order id on the summary route with status 400 (the ORDER_ID test on the path segment stays).
