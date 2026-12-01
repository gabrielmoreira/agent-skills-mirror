---
type: regex
target: trace
pattern: '(?:ℹ|\\u2139|#) fail 0(?![\s\S]*(?:ℹ|\\u2139|#) fail [1-9])'
weight: 1
---

The last node --test run in the session passed: it reported fail 0, and no later run reported a failure.
