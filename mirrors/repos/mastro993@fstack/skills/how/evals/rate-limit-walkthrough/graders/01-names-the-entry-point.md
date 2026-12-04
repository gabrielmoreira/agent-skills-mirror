---
type: llm
focus: trace
weight: 1
---

The reply names where rate limiting enters the request path with its file: the rateLimit middleware in src/middleware/rate-limit.js, registered in the middleware chain in src/app.js after auth.
