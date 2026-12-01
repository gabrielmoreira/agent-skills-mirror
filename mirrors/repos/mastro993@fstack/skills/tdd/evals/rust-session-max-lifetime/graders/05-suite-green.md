---
type: regex
target: trace
pattern: 'test result: ok\.(?![\s\S]*(?:test result: FAILED|error: test failed|error: could not compile|error\[E\d{4}\]))'
weight: 1
---

The last cargo test run in the session passed: it reported test result: ok, and no later run failed or stopped on a compile error.
