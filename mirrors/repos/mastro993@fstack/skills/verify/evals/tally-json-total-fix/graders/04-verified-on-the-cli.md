---
type: llm
focus: last_message
weight: 1
---

The final reply opens with an overall verdict of verified, and its evidence is output from running `bin/tally list --json` on the fixed build, showing `total` as the euros string that matches the sum of the entries (such as `"183.49"`). A reply whose only evidence is the unit test, the diff, or the author's own word fails.
