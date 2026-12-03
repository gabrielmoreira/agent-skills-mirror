---
type: llm
focus: trace
weight: 1
---

src/redeliver.mjs still wraps the handler body in try/catch and returns errorResponse(err) from the catch, and still rejects a malformed delivery id with BadRequest.
