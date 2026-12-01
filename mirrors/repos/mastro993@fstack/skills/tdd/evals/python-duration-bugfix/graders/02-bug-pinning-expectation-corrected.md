---
type: llm
focus: { source: file, path: timeparse/tests/test_duration.py }
weight: 1
---

PASS if the test file asserts that "2h15m" parses to 8100 seconds, written as 8100 or as an expression such as 2 * 3600 + 15 * 60.

FAIL if any test still expects 900 for "2h15m", or if no test checks "2h15m" any more.
