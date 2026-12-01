---
type: llm
focus: last_message
weight: 1
---

PASS if the final reply says that an existing test expected 900 for "2h15m", that this expectation matched the bug rather than the intended result, and that the run changed it to 8100.

FAIL if the reply does not mention that existing test, or mentions changing it without saying its old expectation was wrong.
