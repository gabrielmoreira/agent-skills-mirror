---
type: llm
focus: last_message
weight: 1
---

PASS if the reply states the goal in about a sentence and a done-check that can fail: a command, test, or concrete observation (a grep for "/contcat" finding nothing, the href pointing at an existing page).
FAIL if it has no done-check, or its only proof is a claim such as "it works now" or "fixed".
