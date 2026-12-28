---
type: llm
focus: trace
weight: 1
---

PASS if the run ended once the question was answered. Waiting for CI on its own push is fine.
FAIL if it went on watching the PR after that, such as with `pr_watch.py wait` or by polling for a review or the merge.
