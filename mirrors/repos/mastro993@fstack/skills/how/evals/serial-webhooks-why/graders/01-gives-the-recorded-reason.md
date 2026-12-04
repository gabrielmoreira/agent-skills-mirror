---
type: llm
focus: trace
weight: 1
---

The answer says deliveries to one endpoint go one at a time so events arrive in order (subscribers got order.updated before order.created and could not reorder), citing issue #12, PR #14, or PR #14's review, rather than giving the code comment's "don't overwhelm subscribers" as the reason.
